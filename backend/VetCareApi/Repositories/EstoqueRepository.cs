using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using VetCareApi.Context;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Estoque;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Models;

namespace VetCareApi.Repositories;

public interface IEstoqueRepository
{
    Task<PaginaResponse<ItemEstoqueResumoResponse>> ListarAsync(ListarItensEstoqueQuery filtro, DateOnly hoje,
        CancellationToken ct = default);
    Task<ItemEstoqueResponse?> GetResponseAsync(int id, DateOnly hoje, CancellationToken ct = default);
    Task<ItemEstoque?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<bool> ExisteItemAsync(string nome, string? concentracao, int? ignorarId, CancellationToken ct = default);
    Task<LoteEstoque?> GetLotePorNumeroAsync(int itemId, string numero, CancellationToken ct = default);
    Task<LoteEstoque?> GetLoteAsync(int itemId, int loteId, CancellationToken ct = default);
    Task<List<LoteEstoque>> GetLotesValidosComSaldoAsync(int itemId, DateOnly hoje, CancellationToken ct = default);
    Task<decimal> SomarVencidoAsync(int itemId, DateOnly hoje, CancellationToken ct = default);
    Task<PaginaResponse<MovimentacaoResponse>> ListarMovimentacoesAsync(int itemId, ListarMovimentacoesQuery query,
        CancellationToken ct = default);
    Task<IndicadoresEstoqueResponse> ContarIndicadoresAsync(DateOnly hoje, CancellationToken ct = default);
    Task AddAsync(ItemEstoque item, CancellationToken ct = default);
    Task AddLoteAsync(LoteEstoque lote, CancellationToken ct = default);
    Task AddMovimentacaoAsync(MovimentacaoEstoque movimentacao, CancellationToken ct = default);
    Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class EstoqueRepository(VetCareContext context) : IEstoqueRepository
{
    public async Task<PaginaResponse<ItemEstoqueResumoResponse>> ListarAsync(ListarItensEstoqueQuery filtro,
        DateOnly hoje, CancellationToken ct = default)
    {
        var limite = hoje.AddDays(EstoqueMappings.DiasAlertaValidade);
        var query = context.ItensEstoque.AsNoTracking();

        if (!filtro.IncluirInativos) query = query.Where(i => i.Ativo);
        if (filtro.Tipo is { } tipo) query = query.Where(i => i.Tipo == tipo);

        if (!string.IsNullOrWhiteSpace(filtro.Busca))
        {
            var termo = filtro.Busca.Trim();
            query = query.Where(i => i.Nome.Contains(termo)
                                     || (i.PrincipioAtivo != null && i.PrincipioAtivo.Contains(termo)));
        }

        query = filtro.Alerta switch
        {
            // RN12
            FiltroAlertaEstoque.AbaixoDoMinimo => query.Where(i =>
                (i.Lotes.Where(l => l.Validade >= hoje).Sum(l => (decimal?)l.Quantidade) ?? 0) <= i.EstoqueMinimo),
            FiltroAlertaEstoque.Vencendo => query.Where(i =>
                i.Lotes.Any(l => l.Quantidade > 0 && l.Validade >= hoje && l.Validade <= limite)),
            FiltroAlertaEstoque.Vencidos => query.Where(i => i.Lotes.Any(l => l.Quantidade > 0 && l.Validade < hoje)),
            _ => query
        };

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderBy(i => i.Nome).ThenBy(i => i.Concentracao)
            .Skip((filtro.Pagina - 1) * filtro.TamanhoPagina)
            .Take(filtro.TamanhoPagina)
            .Select(EstoqueMappings.ParaResumo(hoje))
            .ToListAsync(ct);

        return new PaginaResponse<ItemEstoqueResumoResponse>(itens, total, filtro.Pagina, filtro.TamanhoPagina);
    }

    public Task<ItemEstoqueResponse?> GetResponseAsync(int id, DateOnly hoje, CancellationToken ct = default) =>
        context.ItensEstoque.AsNoTracking().Where(i => i.Id == id).Select(EstoqueMappings.ParaResponse(hoje))
            .FirstOrDefaultAsync(ct);

    public Task<ItemEstoque?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.ItensEstoque.FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task<bool> ExisteItemAsync(string nome, string? concentracao, int? ignorarId,
        CancellationToken ct = default) =>
        context.ItensEstoque.AnyAsync(i => i.Nome == nome && i.Concentracao == concentracao && i.Id != ignorarId, ct);

    public Task<LoteEstoque?> GetLotePorNumeroAsync(int itemId, string numero, CancellationToken ct = default) =>
        context.LotesEstoque.FirstOrDefaultAsync(l => l.ItemId == itemId && l.Numero == numero, ct);

    public Task<LoteEstoque?> GetLoteAsync(int itemId, int loteId, CancellationToken ct = default) =>
        context.LotesEstoque.FirstOrDefaultAsync(l => l.ItemId == itemId && l.Id == loteId, ct);

    // FEFO (first expired, first out): o lote que vence primeiro sai primeiro. Vencidos ficam de fora (RN14).
    public Task<List<LoteEstoque>> GetLotesValidosComSaldoAsync(int itemId, DateOnly hoje,
        CancellationToken ct = default) =>
        context.LotesEstoque
            .Where(l => l.ItemId == itemId && l.Quantidade > 0 && l.Validade >= hoje)
            .OrderBy(l => l.Validade).ThenBy(l => l.Id)
            .ToListAsync(ct);

    public async Task<decimal> SomarVencidoAsync(int itemId, DateOnly hoje, CancellationToken ct = default) =>
        await context.LotesEstoque.Where(l => l.ItemId == itemId && l.Validade < hoje)
            .SumAsync(l => (decimal?)l.Quantidade, ct) ?? 0;

    public async Task<PaginaResponse<MovimentacaoResponse>> ListarMovimentacoesAsync(int itemId,
        ListarMovimentacoesQuery query, CancellationToken ct = default)
    {
        var movimentacoes = context.MovimentacoesEstoque.AsNoTracking().Where(m => m.ItemId == itemId);
        var total = await movimentacoes.CountAsync(ct);
        var itens = await movimentacoes
            .OrderByDescending(m => m.Data).ThenByDescending(m => m.Id)
            .Skip((query.Pagina - 1) * query.TamanhoPagina)
            .Take(query.TamanhoPagina)
            .Select(EstoqueMappings.ParaMovimentacao)
            .ToListAsync(ct);
        return new PaginaResponse<MovimentacaoResponse>(itens, total, query.Pagina, query.TamanhoPagina);
    }

    // Sequencial: as contagens compartilham o mesmo DbContext. Só itens ativos.
    public async Task<IndicadoresEstoqueResponse> ContarIndicadoresAsync(DateOnly hoje,
        CancellationToken ct = default)
    {
        var limite = hoje.AddDays(EstoqueMappings.DiasAlertaValidade);
        var ativos = context.ItensEstoque.Where(i => i.Ativo);
        var lotesDeAtivos = context.LotesEstoque.Where(l => l.Item.Ativo && l.Quantidade > 0);
        return new IndicadoresEstoqueResponse(
            await ativos.CountAsync(ct),
            await ativos.CountAsync(i =>
                (i.Lotes.Where(l => l.Validade >= hoje).Sum(l => (decimal?)l.Quantidade) ?? 0) <= i.EstoqueMinimo, ct),
            await lotesDeAtivos.CountAsync(l => l.Validade >= hoje && l.Validade <= limite, ct),
            await lotesDeAtivos.CountAsync(l => l.Validade < hoje, ct));
    }

    public async Task AddAsync(ItemEstoque item, CancellationToken ct = default) =>
        await context.ItensEstoque.AddAsync(item, ct);

    public async Task AddLoteAsync(LoteEstoque lote, CancellationToken ct = default) =>
        await context.LotesEstoque.AddAsync(lote, ct);

    public async Task AddMovimentacaoAsync(MovimentacaoEstoque movimentacao, CancellationToken ct = default) =>
        await context.MovimentacoesEstoque.AddAsync(movimentacao, ct);

    // Serializável: duas saídas simultâneas do mesmo lote não podem ambas ver o saldo antigo e deixá-lo negativo.
    public Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default) =>
        context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
