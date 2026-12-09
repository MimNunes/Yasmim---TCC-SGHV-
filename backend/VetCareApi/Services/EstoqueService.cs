using System.Globalization;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Estoque;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IEstoqueService
{
    Task<PaginaResponse<ItemEstoqueResumoResponse>> ListarAsync(ListarItensEstoqueQuery filtro,
        CancellationToken ct = default);
    Task<IndicadoresEstoqueResponse> ObterIndicadoresAsync(CancellationToken ct = default);
    Task<ItemEstoqueResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<ItemEstoqueResponse> CriarAsync(SalvarItemEstoqueRequest request, CancellationToken ct = default);
    Task<ItemEstoqueResponse> AtualizarAsync(int id, SalvarItemEstoqueRequest request, CancellationToken ct = default);
    Task AlterarSituacaoAsync(int id, bool ativo, CancellationToken ct = default);
    Task<PaginaResponse<MovimentacaoResponse>> ListarMovimentacoesAsync(int id, ListarMovimentacoesQuery query,
        CancellationToken ct = default);
    Task<ItemEstoqueResponse> RegistrarEntradaAsync(int id, EntradaEstoqueRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ItemEstoqueResponse> RegistrarSaidaAsync(int id, SaidaEstoqueRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ItemEstoque> BaixarParaPrescricaoAsync(int itemId, decimal quantidade, Receituario receituario,
        int usuarioId, CancellationToken ct = default);
}

public class EstoqueService(IEstoqueRepository estoque, TimeProvider tempo) : IEstoqueService
{
    public static readonly MotivoMovimentacao[] MotivosDeEntrada =
        [MotivoMovimentacao.Compra, MotivoMovimentacao.Doacao, MotivoMovimentacao.Devolucao, MotivoMovimentacao.Ajuste];

    // Prescrição fica de fora: a baixa pelo receituário é automática (RN13), não manual.
    public static readonly MotivoMovimentacao[] MotivosDeSaida =
        [MotivoMovimentacao.UsoInterno, MotivoMovimentacao.Perda, MotivoMovimentacao.Vencimento, MotivoMovimentacao.Ajuste];

    private static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

    public Task<PaginaResponse<ItemEstoqueResumoResponse>> ListarAsync(ListarItensEstoqueQuery filtro,
        CancellationToken ct = default) =>
        estoque.ListarAsync(filtro, Hoje(), ct);

    public Task<IndicadoresEstoqueResponse> ObterIndicadoresAsync(CancellationToken ct = default) =>
        estoque.ContarIndicadoresAsync(Hoje(), ct);

    public async Task<ItemEstoqueResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await estoque.GetResponseAsync(id, Hoje(), ct) ?? throw NaoEncontrado();

    public async Task<ItemEstoqueResponse> CriarAsync(SalvarItemEstoqueRequest request, CancellationToken ct = default)
    {
        var item = request.ToEntity(tempo.GetUtcNow().UtcDateTime);
        await GarantirUnicoAsync(item.Nome, item.Concentracao, null, ct);

        await estoque.AddAsync(item, ct);
        await estoque.SaveChangesAsync(ct);
        return await ObterAsync(item.Id, ct);
    }

    public async Task<ItemEstoqueResponse> AtualizarAsync(int id, SalvarItemEstoqueRequest request,
        CancellationToken ct = default)
    {
        var item = await estoque.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        request.AplicarEm(item);
        await GarantirUnicoAsync(item.Nome, item.Concentracao, id, ct);

        await estoque.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // Inativar preserva lotes e movimentações (rastreabilidade); o item só sai das listas e não movimenta mais.
    public async Task AlterarSituacaoAsync(int id, bool ativo, CancellationToken ct = default)
    {
        var item = await estoque.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        item.Ativo = ativo;
        await estoque.SaveChangesAsync(ct);
    }

    public async Task<PaginaResponse<MovimentacaoResponse>> ListarMovimentacoesAsync(int id,
        ListarMovimentacoesQuery query, CancellationToken ct = default)
    {
        _ = await estoque.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        return await estoque.ListarMovimentacoesAsync(id, query, ct);
    }

    // RF07: entrada num lote. O mesmo número de lote só soma se a validade for a mesma.
    public async Task<ItemEstoqueResponse> RegistrarEntradaAsync(int id, EntradaEstoqueRequest request,
        int usuarioId, CancellationToken ct = default)
    {
        var hoje = Hoje();
        var agora = tempo.GetUtcNow().UtcDateTime;
        var numero = request.Lote.Trim().ToUpperInvariant();
        var validade = request.Validade!.Value;
        if (validade < hoje)
            throw new RegraNegocioException("Este lote já está vencido e não pode entrar no estoque.");

        await using var transacao = await estoque.IniciarTransacaoSerializavelAsync(ct);
        var item = await ItemAtivoAsync(id, ct);

        var lote = await estoque.GetLotePorNumeroAsync(item.Id, numero, ct);
        if (lote is null)
        {
            lote = new LoteEstoque { ItemId = item.Id, Numero = numero, Validade = validade, DataEntrada = agora };
            await estoque.AddLoteAsync(lote, ct);
        }
        else if (lote.Validade != validade)
        {
            throw new RegraNegocioException(
                $"O lote {numero} já está cadastrado com validade {lote.Validade:dd/MM/yyyy}. Confira a validade informada.");
        }

        lote.Quantidade += request.Quantidade;
        await estoque.AddMovimentacaoAsync(Movimentacao(item, lote, TipoMovimentacao.Entrada, request.Motivo,
            request.Quantidade, request.Observacao, usuarioId, agora), ct);

        await estoque.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RF07: saída manual. Sem lote informado, consome do que vence primeiro (FEFO), sem tocar nos vencidos.
    // A mesma lógica faz a baixa automática da prescrição (BaixarParaPrescricaoAsync, RN13).
    public async Task<ItemEstoqueResponse> RegistrarSaidaAsync(int id, SaidaEstoqueRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var hoje = Hoje();
        var agora = tempo.GetUtcNow().UtcDateTime;

        await using var transacao = await estoque.IniciarTransacaoSerializavelAsync(ct);
        var item = await ItemAtivoAsync(id, ct);

        if (request.LoteId is { } loteId)
        {
            var lote = await estoque.GetLoteAsync(item.Id, loteId, ct)
                       ?? throw new NaoEncontradoException("Lote não encontrado.");
            var vencido = lote.VencidoEm(hoje);

            // RN14 (espírito): lote vencido só sai do estoque como descarte.
            if (vencido && request.Motivo is not (MotivoMovimentacao.Vencimento or MotivoMovimentacao.Perda
                    or MotivoMovimentacao.Ajuste))
                throw new RegraNegocioException(
                    $"O lote {lote.Numero} está vencido e não pode ser usado. Registre a saída como vencimento.");
            if (!vencido && request.Motivo == MotivoMovimentacao.Vencimento)
                throw new RegraNegocioException($"O lote {lote.Numero} ainda está dentro da validade.");
            if (lote.Quantidade < request.Quantidade)
                throw new RegraNegocioException(
                    $"Saldo insuficiente no lote {lote.Numero}: há {Formatar(lote.Quantidade, item)}.");

            lote.Quantidade -= request.Quantidade;
            await estoque.AddMovimentacaoAsync(Movimentacao(item, lote, TipoMovimentacao.Saida, request.Motivo,
                request.Quantidade, request.Observacao, usuarioId, agora), ct);
        }
        else
        {
            if (request.Motivo == MotivoMovimentacao.Vencimento)
                throw new RegraNegocioException("Para registrar o vencimento, escolha o lote vencido.");

            var lotes = await estoque.GetLotesValidosComSaldoAsync(item.Id, hoje, ct);
            var disponivel = lotes.Sum(l => l.Quantidade);
            if (disponivel < request.Quantidade)
                throw new RegraNegocioException(
                    $"Estoque insuficiente de {item.Nome}: há {Formatar(disponivel, item)} dentro da validade.");

            await BaixarFefoAsync(item, lotes, request.Quantidade, request.Motivo, request.Observacao, usuarioId,
                agora, null, ct);
        }

        await estoque.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        // TODO: RN12 — notificar a equipe quando o item atingir o mínimo (depende do RF12). Hoje o alerta
        // aparece na resposta (AbaixoDoMinimo), na lista do estoque e no bloco da tela inicial.
        return await ObterAsync(id, ct);
    }

    // RN13 e RN14: baixa da prescrição. Roda dentro da transação do receituário (mesmo DbContext) e não
    // grava: quem chama salva tudo junto, e uma falha desfaz receita e baixas.
    public async Task<ItemEstoque> BaixarParaPrescricaoAsync(int itemId, decimal quantidade,
        Receituario receituario, int usuarioId, CancellationToken ct = default)
    {
        var hoje = Hoje();
        var item = await estoque.GetByIdAsync(itemId, ct)
                   ?? throw new NaoEncontradoException("Medicamento não encontrado no estoque.");
        if (!item.Ativo)
            throw new RegraNegocioException($"{NomeCompleto(item)} está inativo no estoque e não pode ser dispensado.");

        var lotes = await estoque.GetLotesValidosComSaldoAsync(item.Id, hoje, ct);
        var disponivel = lotes.Sum(l => l.Quantidade);
        if (disponivel < quantidade)
        {
            // RN14: o saldo vencido não conta; a mensagem explica por que o medicamento "sumiu".
            var vencido = await estoque.SomarVencidoAsync(item.Id, hoje, ct);
            var detalhe = vencido > 0
                ? $" Há {Formatar(vencido, item)} em lote vencido, que não pode ser prescrito (RN14)."
                : "";
            // RN13: indisponível — a receita pode sair sem dispensar, para o responsável adquirir.
            throw new RegraNegocioException(
                $"{NomeCompleto(item)} indisponível: há {Formatar(disponivel, item)} dentro da validade para " +
                $"dispensar {Formatar(quantidade, item)}.{detalhe} Prescreva sem dispensar pela clínica ou reduza a quantidade.");
        }

        await BaixarFefoAsync(item, lotes, quantidade, MotivoMovimentacao.Prescricao, null, usuarioId,
            tempo.GetUtcNow().UtcDateTime, receituario, ct);
        return item;
    }

    // FEFO: consome os lotes válidos na ordem recebida (validade crescente), dividindo entre lotes se preciso.
    private async Task BaixarFefoAsync(ItemEstoque item, List<LoteEstoque> lotes, decimal quantidade,
        MotivoMovimentacao motivo, string? observacao, int usuarioId, DateTime agora, Receituario? receituario,
        CancellationToken ct)
    {
        var restante = quantidade;
        foreach (var lote in lotes)
        {
            if (restante == 0) break;
            var retirada = Math.Min(lote.Quantidade, restante);
            lote.Quantidade -= retirada;
            restante -= retirada;
            var movimentacao = Movimentacao(item, lote, TipoMovimentacao.Saida, motivo, retirada, observacao,
                usuarioId, agora);
            movimentacao.Receituario = receituario;
            await estoque.AddMovimentacaoAsync(movimentacao, ct);
        }
    }

    private static MovimentacaoEstoque Movimentacao(ItemEstoque item, LoteEstoque lote, TipoMovimentacao tipo,
        MotivoMovimentacao motivo, decimal quantidade, string? observacao, int usuarioId, DateTime agora) => new()
    {
        ItemId = item.Id,
        Lote = lote,
        Tipo = tipo,
        Motivo = motivo,
        Quantidade = quantidade,
        Observacao = EstoqueMappings.Normalizar(observacao),
        Data = agora,
        UsuarioId = usuarioId
    };

    public static string NomeCompleto(ItemEstoque item) =>
        item.Concentracao is null ? item.Nome : $"{item.Nome} {item.Concentracao}";

    private async Task<ItemEstoque> ItemAtivoAsync(int id, CancellationToken ct)
    {
        var item = await estoque.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        if (!item.Ativo)
            throw new RegraNegocioException("O item está inativo. Reative-o para movimentar o estoque.");
        return item;
    }

    private async Task GarantirUnicoAsync(string nome, string? concentracao, int? ignorarId, CancellationToken ct)
    {
        if (await estoque.ExisteItemAsync(nome, concentracao, ignorarId, ct))
            throw new ConflitoException("Já existe um item com este nome e esta concentração.");
    }

    // A validade é um dia do calendário: "hoje" no horário de Brasília.
    private DateOnly Hoje() => DateOnly.FromDateTime(Fuso.ParaBrasilia(tempo.GetUtcNow().UtcDateTime));

    private static string Formatar(decimal quantidade, ItemEstoque item) =>
        $"{quantidade.ToString("0.##", PtBr)} {item.Unidade}";

    private static NaoEncontradoException NaoEncontrado() => new("Item de estoque não encontrado.");
}
