using System.Globalization;
using Microsoft.AspNetCore.Identity;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Financeiro;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IFinanceiroService
{
    Task<IReadOnlyList<PrecoAtendimentoResponse>> ListarPrecosAsync(CancellationToken ct = default);
    Task<PrecoAtendimentoResponse> SalvarPrecoAsync(TipoConsulta tipo, SalvarPrecoRequest request,
        CancellationToken ct = default);
    Task<PaginaResponse<CobrancaResumoResponse>> ListarAsync(ListarCobrancasQuery filtro, CancellationToken ct = default);
    Task<IndicadoresFinanceiroResponse> ObterIndicadoresAsync(CancellationToken ct = default);
    Task<CobrancaResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<CobrancaResponse> CriarAvulsaAsync(CriarCobrancaRequest request, CancellationToken ct = default);
    Task<CobrancaResponse> AdicionarItemAsync(int id, ItemCobrancaRequest request, CancellationToken ct = default);
    Task<CobrancaResponse> RegistrarPagamentoAsync(int id, PagamentoRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<CobrancaResponse> ConcederDescontoAsync(int id, DescontoRequest request, int usuarioId,
        CancellationToken ct = default);
    Task GerarParaAtendimentoAsync(Prontuario prontuario, CancellationToken ct = default);
}

public class FinanceiroService(
    IFinanceiroRepository financeiro,
    ITutorRepository tutores,
    IAnimalRepository animais,
    UserManager<Usuario> usuarios,
    TimeProvider tempo) : IFinanceiroService
{
    private static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

    // Todos os tipos de atendimento; sem preço cadastrado, R$ 0,00.
    public async Task<IReadOnlyList<PrecoAtendimentoResponse>> ListarPrecosAsync(CancellationToken ct = default)
    {
        var cadastrados = (await financeiro.ListarPrecosAsync(ct)).ToDictionary(p => p.TipoConsulta, p => p.Valor);
        return Enum.GetValues<TipoConsulta>()
            .Select(t => new PrecoAtendimentoResponse(t, cadastrados.GetValueOrDefault(t)))
            .ToList();
    }

    public async Task<PrecoAtendimentoResponse> SalvarPrecoAsync(TipoConsulta tipo, SalvarPrecoRequest request,
        CancellationToken ct = default)
    {
        if (!Enum.IsDefined(tipo)) throw new NaoEncontradoException("Tipo de atendimento inválido.");
        var preco = await financeiro.GetPrecoAsync(tipo, ct);
        if (preco is null)
        {
            preco = new PrecoAtendimento { TipoConsulta = tipo };
            await financeiro.AddPrecoAsync(preco, ct);
        }
        preco.Valor = request.Valor;
        await financeiro.SaveChangesAsync(ct);
        return new PrecoAtendimentoResponse(tipo, preco.Valor);
    }

    public Task<PaginaResponse<CobrancaResumoResponse>> ListarAsync(ListarCobrancasQuery filtro,
        CancellationToken ct = default) =>
        financeiro.ListarAsync(filtro, ct);

    // "Hoje" e "este mês" no calendário de Brasília.
    public Task<IndicadoresFinanceiroResponse> ObterIndicadoresAsync(CancellationToken ct = default)
    {
        var agora = tempo.GetUtcNow().UtcDateTime;
        var (inicioDia, _) = Fuso.DiaEmUtc(agora);
        var hoje = Fuso.ParaBrasilia(agora);
        var inicioMes = TimeZoneInfo.ConvertTimeToUtc(new DateTime(hoje.Year, hoje.Month, 1), Fuso.Brasilia);
        return financeiro.ContarIndicadoresAsync(inicioDia, inicioMes, ct);
    }

    public async Task<CobrancaResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await financeiro.GetResponseAsync(id, ct) ?? throw NaoEncontrada();

    public async Task<CobrancaResponse> CriarAvulsaAsync(CriarCobrancaRequest request, CancellationToken ct = default)
    {
        var tutor = await tutores.GetByIdAsync(request.TutorId, ct)
                    ?? throw new NaoEncontradoException("Responsável não encontrado.");
        if (request.AnimalId is { } animalId)
        {
            var animal = await animais.GetByIdAsync(animalId, ct)
                         ?? throw new NaoEncontradoException("Paciente não encontrado.");
            if (animal.TutorId != tutor.Id)
                throw new RegraNegocioException("O paciente informado é de outro responsável.");
        }

        var agora = tempo.GetUtcNow().UtcDateTime;
        var cobranca = new Cobranca
        {
            TutorId = tutor.Id,
            AnimalId = request.AnimalId,
            Descricao = request.Descricao.Trim(),
            DataCriacao = agora,
            Itens = request.Itens.Select(i => NovoItem(i, agora)).ToList()
        };
        await financeiro.AddAsync(cobranca, ct);
        await financeiro.SaveChangesAsync(ct);
        return await ObterAsync(cobranca.Id, ct);
    }

    // Itens avulsos: medicamentos, exames ou outros serviços cobrados à parte (sem preço automático).
    public async Task<CobrancaResponse> AdicionarItemAsync(int id, ItemCobrancaRequest request,
        CancellationToken ct = default)
    {
        var cobranca = await financeiro.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        cobranca.Itens.Add(NovoItem(request, tempo.GetUtcNow().UtcDateTime));
        await financeiro.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN16: pagamento parcial com controle do saldo; não aceita valor maior que o saldo devedor.
    public async Task<CobrancaResponse> RegistrarPagamentoAsync(int id, PagamentoRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        await using var transacao = await financeiro.IniciarTransacaoSerializavelAsync(ct);
        var cobranca = await financeiro.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        var saldo = Saldo(cobranca);
        if (saldo <= 0) throw new RegraNegocioException("Esta cobrança já está quitada.");
        if (request.Valor > saldo)
            throw new RegraNegocioException($"O valor é maior que o saldo devedor ({Moeda(saldo)}).");

        cobranca.Pagamentos.Add(new Pagamento
        {
            Valor = request.Valor,
            Forma = request.Forma,
            Data = tempo.GetUtcNow().UtcDateTime,
            RegistradoPorId = usuarioId
        });
        await financeiro.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN17: só o administrador concede desconto — conferido aqui, além do perfil exigido no controller.
    // O desconto substitui o anterior e não pode deixar o total abaixo do que já foi pago.
    public async Task<CobrancaResponse> ConcederDescontoAsync(int id, DescontoRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var usuario = await usuarios.FindByIdAsync(usuarioId.ToString(CultureInfo.InvariantCulture));
        if (usuario is null || !await usuarios.IsInRoleAsync(usuario, Perfis.Administrador))
            throw new RegraNegocioException("Somente o administrador pode conceder desconto (RN17).");

        await using var transacao = await financeiro.IniciarTransacaoSerializavelAsync(ct);
        var cobranca = await financeiro.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        var limite = Bruto(cobranca) - Pago(cobranca);
        if (request.Valor > limite)
            throw new RegraNegocioException($"O desconto máximo para esta cobrança é {Moeda(limite)}.");

        cobranca.Desconto = request.Valor;
        cobranca.MotivoDesconto = EstoqueMappings.Normalizar(request.Motivo);
        cobranca.DescontoConcedidoPorId = usuarioId;
        await financeiro.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN15: chamado pelo ProntuarioService no encerramento, dentro da mesma transação; não grava sozinho.
    // Valor do atendimento pela tabela de preços do tipo de consulta.
    public async Task GerarParaAtendimentoAsync(Prontuario prontuario, CancellationToken ct = default)
    {
        var consulta = prontuario.Consulta;
        var animal = await animais.GetByIdAsync(consulta.AnimalId, ct)
                     ?? throw new NaoEncontradoException("Paciente não encontrado.");
        var preco = await financeiro.GetPrecoAsync(consulta.Tipo, ct);
        var agora = tempo.GetUtcNow().UtcDateTime;
        var data = Fuso.ParaBrasilia(consulta.DataHora).ToString("dd/MM/yyyy", PtBr);

        await financeiro.AddAsync(new Cobranca
        {
            TutorId = animal.TutorId,
            AnimalId = animal.Id,
            Prontuario = prontuario,
            Descricao = $"Atendimento de {animal.Nome} em {data}",
            DataCriacao = agora,
            Itens =
            [
                new ItemCobranca
                {
                    Descricao = $"{RotuloTipo(consulta.Tipo)} ({data})",
                    Quantidade = 1,
                    ValorUnitario = preco?.Valor ?? 0,
                    DataInclusao = agora
                }
            ]
        }, ct);
    }

    private static ItemCobranca NovoItem(ItemCobrancaRequest i, DateTime agora) => new()
    {
        Descricao = i.Descricao.Trim(),
        Quantidade = i.Quantidade,
        ValorUnitario = i.ValorUnitario,
        DataInclusao = agora
    };

    private static decimal Bruto(Cobranca c) => c.Itens.Sum(i => i.Quantidade * i.ValorUnitario);
    private static decimal Pago(Cobranca c) => c.Pagamentos.Sum(p => p.Valor);
    private static decimal Saldo(Cobranca c) => Bruto(c) - c.Desconto - Pago(c);
    private static string Moeda(decimal valor) => valor.ToString("C", PtBr);

    public static string RotuloTipo(TipoConsulta tipo) => tipo switch
    {
        TipoConsulta.Consulta => "Consulta",
        TipoConsulta.Retorno => "Retorno",
        TipoConsulta.Vacinacao => "Vacinação",
        TipoConsulta.Cirurgia => "Cirurgia",
        TipoConsulta.Emergencia => "Emergência",
        _ => tipo.ToString()
    };

    private static NaoEncontradoException NaoEncontrada() => new("Cobrança não encontrada.");
}
