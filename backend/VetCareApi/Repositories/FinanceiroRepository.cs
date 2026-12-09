using System.Data;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using VetCareApi.Context;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Financeiro;
using VetCareApi.Models;
using VetCareApi.Models.Enums;

namespace VetCareApi.Repositories;

public interface IFinanceiroRepository
{
    Task<List<PrecoAtendimento>> ListarPrecosAsync(CancellationToken ct = default);
    Task<PrecoAtendimento?> GetPrecoAsync(TipoConsulta tipo, CancellationToken ct = default);
    Task AddPrecoAsync(PrecoAtendimento preco, CancellationToken ct = default);
    Task<PaginaResponse<CobrancaResumoResponse>> ListarAsync(ListarCobrancasQuery filtro,
        CancellationToken ct = default);
    Task<CobrancaResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task<Cobranca?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<IndicadoresFinanceiroResponse> ContarIndicadoresAsync(DateTime inicioDiaUtc, DateTime inicioMesUtc,
        CancellationToken ct = default);
    Task AddAsync(Cobranca cobranca, CancellationToken ct = default);
    Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class FinanceiroRepository(VetCareContext context) : IFinanceiroRepository
{
    // Saldo em aberto calculado no SQL: itens − desconto − pagamentos.
    private static readonly Expression<Func<Cobranca, bool>> EmAberto = c =>
        (c.Itens.Sum(i => (decimal?)(i.Quantidade * i.ValorUnitario)) ?? 0) - c.Desconto
        - (c.Pagamentos.Sum(p => (decimal?)p.Valor) ?? 0) > 0;

    public Task<List<PrecoAtendimento>> ListarPrecosAsync(CancellationToken ct = default) =>
        context.PrecosAtendimento.AsNoTracking().ToListAsync(ct);

    public Task<PrecoAtendimento?> GetPrecoAsync(TipoConsulta tipo, CancellationToken ct = default) =>
        context.PrecosAtendimento.FirstOrDefaultAsync(p => p.TipoConsulta == tipo, ct);

    public async Task AddPrecoAsync(PrecoAtendimento preco, CancellationToken ct = default) =>
        await context.PrecosAtendimento.AddAsync(preco, ct);

    public async Task<PaginaResponse<CobrancaResumoResponse>> ListarAsync(ListarCobrancasQuery filtro,
        CancellationToken ct = default)
    {
        var query = context.Cobrancas.AsNoTracking();
        if (filtro.TutorId is { } tutorId) query = query.Where(c => c.TutorId == tutorId);
        query = filtro.Situacao switch
        {
            FiltroSituacaoCobranca.EmAberto => query.Where(EmAberto),
            FiltroSituacaoCobranca.Quitadas => query.Where(c =>
                (c.Itens.Sum(i => (decimal?)(i.Quantidade * i.ValorUnitario)) ?? 0) - c.Desconto
                - (c.Pagamentos.Sum(p => (decimal?)p.Valor) ?? 0) <= 0),
            _ => query
        };
        if (!string.IsNullOrWhiteSpace(filtro.Busca))
        {
            var termo = filtro.Busca.Trim();
            query = query.Where(c => c.Tutor.Nome.Contains(termo)
                                     || (c.Animal != null && c.Animal.Nome.Contains(termo))
                                     || c.Descricao.Contains(termo));
        }

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderByDescending(c => c.DataCriacao)
            .Skip((filtro.Pagina - 1) * filtro.TamanhoPagina)
            .Take(filtro.TamanhoPagina)
            .Select(c => new CobrancaResumoResponse(
                c.Id,
                c.Descricao,
                c.TutorId,
                c.Tutor.Nome,
                c.Animal != null ? c.Animal.Nome : null,
                c.DataCriacao,
                c.Itens.Sum(i => (decimal?)(i.Quantidade * i.ValorUnitario)) ?? 0,
                c.Desconto,
                c.Pagamentos.Sum(p => (decimal?)p.Valor) ?? 0))
            .ToListAsync(ct);
        return new PaginaResponse<CobrancaResumoResponse>(itens, total, filtro.Pagina, filtro.TamanhoPagina);
    }

    public Task<CobrancaResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        context.Cobrancas.AsNoTracking().Where(c => c.Id == id)
            .Select(c => new CobrancaResponse(
                c.Id,
                c.Descricao,
                c.TutorId,
                c.Tutor.Nome,
                c.Tutor.Cpf,
                c.AnimalId,
                c.Animal != null ? c.Animal.Nome : null,
                c.ProntuarioId,
                c.DataCriacao,
                c.Desconto,
                c.MotivoDesconto,
                c.DescontoConcedidoPor != null ? c.DescontoConcedidoPor.Nome : null,
                c.Itens.OrderBy(i => i.Id)
                    .Select(i => new ItemCobrancaResponse(i.Id, i.Descricao, i.Quantidade, i.ValorUnitario))
                    .ToList(),
                c.Pagamentos.OrderBy(p => p.Data)
                    .Select(p => new PagamentoResponse(p.Id, p.Valor, p.Forma, p.Data, p.RegistradoPor.Nome))
                    .ToList()))
            .FirstOrDefaultAsync(ct);

    // Com tracking e com os filhos: os totais são conferidos em memória antes de gravar.
    public Task<Cobranca?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Cobrancas.Include(c => c.Itens).Include(c => c.Pagamentos).AsSplitQuery()
            .FirstOrDefaultAsync(c => c.Id == id, ct);

    // Sequencial: as consultas compartilham o mesmo DbContext.
    public async Task<IndicadoresFinanceiroResponse> ContarIndicadoresAsync(DateTime inicioDiaUtc,
        DateTime inicioMesUtc, CancellationToken ct = default)
    {
        var abertas = context.Cobrancas.Where(EmAberto);
        var quantidade = await abertas.CountAsync(ct);
        var saldo = await abertas.SumAsync(c =>
            (c.Itens.Sum(i => (decimal?)(i.Quantidade * i.ValorUnitario)) ?? 0) - c.Desconto
            - (c.Pagamentos.Sum(p => (decimal?)p.Valor) ?? 0), ct);
        var hoje = await context.Pagamentos.Where(p => p.Data >= inicioDiaUtc).SumAsync(p => (decimal?)p.Valor, ct) ?? 0;
        var mes = await context.Pagamentos.Where(p => p.Data >= inicioMesUtc).SumAsync(p => (decimal?)p.Valor, ct) ?? 0;
        return new IndicadoresFinanceiroResponse(quantidade, saldo, hoje, mes);
    }

    public async Task AddAsync(Cobranca cobranca, CancellationToken ct = default) =>
        await context.Cobrancas.AddAsync(cobranca, ct);

    // RN16 sob concorrência: dois pagamentos simultâneos não podem ambos caber no mesmo saldo.
    public Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default) =>
        context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
