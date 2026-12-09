using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Receituarios;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;

namespace VetCareApi.Services;

public interface IReceituarioService
{
    Task<IReadOnlyList<ReceituarioResumoResponse>> ListarAsync(ListarReceituariosQuery filtro,
        CancellationToken ct = default);
    Task<ReceituarioResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<ReceituarioResponse> EmitirAsync(EmitirReceituarioRequest request, int usuarioId,
        CancellationToken ct = default);
}

public class ReceituarioService(
    IReceituarioRepository receituarios,
    IProntuarioRepository prontuarios,
    IFuncionarioRepository funcionarios,
    IEstoqueRepository estoqueRepositorio,
    IEstoqueService estoque,
    TimeProvider tempo) : IReceituarioService
{
    public Task<IReadOnlyList<ReceituarioResumoResponse>> ListarAsync(ListarReceituariosQuery filtro,
        CancellationToken ct = default) =>
        receituarios.ListarAsync(filtro, ct);

    public async Task<ReceituarioResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await receituarios.GetResponseAsync(id, ct) ?? throw new NaoEncontradoException("Receituário não encontrado.");

    // RF06: emitido pelo veterinário (RN07) durante o atendimento. Receita e baixas do estoque (RN13) na mesma
    // transação serializável: se um medicamento estiver indisponível ou vencido (RN14), nada é gravado.
    public async Task<ReceituarioResponse> EmitirAsync(EmitirReceituarioRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await funcionarios.GetIdVeterinarioAtivoPorUsuarioAsync(usuarioId, ct)
                            ?? throw new RegraNegocioException("Somente veterinários ativos podem emitir receituários.");

        var prontuario = await prontuarios.GetByIdAsync(request.ProntuarioId, ct)
                         ?? throw new NaoEncontradoException("Prontuário não encontrado.");
        // RN08: o prontuário encerrado não recebe novos registros.
        if (prontuario.Encerrado)
            throw new RegraNegocioException(
                "O prontuário já foi encerrado. Receituários são emitidos durante o atendimento.");

        var receituario = new Receituario
        {
            ProntuarioId = prontuario.Id,
            VeterinarioId = veterinarioId,
            DataEmissao = tempo.GetUtcNow().UtcDateTime,
            Orientacoes = EstoqueMappings.Normalizar(request.Orientacoes)
        };

        await using var transacao = await estoqueRepositorio.IniciarTransacaoSerializavelAsync(ct);

        foreach (var (pedido, ordem) in request.Itens.Select((p, i) => (p, i)))
        {
            var item = new ItemReceituario
            {
                Ordem = ordem,
                Posologia = pedido.Posologia.Trim(),
                ItemEstoqueId = pedido.ItemEstoqueId,
                QuantidadeDispensada = pedido.QuantidadeDispensada
            };

            if (pedido.ItemEstoqueId is { } itemEstoqueId)
            {
                var doEstoque = pedido.QuantidadeDispensada is { } quantidade
                    // RN13 e RN14: baixa dos lotes dentro da validade, o que vence primeiro sai primeiro.
                    ? await estoque.BaixarParaPrescricaoAsync(itemEstoqueId, quantidade, receituario, usuarioId, ct)
                    : await estoqueRepositorio.GetByIdAsync(itemEstoqueId, ct)
                      ?? throw new NaoEncontradoException("Medicamento não encontrado no estoque.");
                item.Medicamento = EstoqueService.NomeCompleto(doEstoque);
            }
            else
            {
                item.Medicamento = pedido.Medicamento!.Trim();
            }

            receituario.Itens.Add(item);
        }

        await receituarios.AddAsync(receituario, ct);
        await receituarios.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return await ObterAsync(receituario.Id, ct);
    }
}
