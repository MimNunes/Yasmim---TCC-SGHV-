using System.Data;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using VetCareApi.Context;
using VetCareApi.DTOs.Internacoes;
using VetCareApi.Models;

namespace VetCareApi.Repositories;

public interface IInternacaoRepository
{
    Task<IReadOnlyList<LeitoResponse>> ListarLeitosAsync(bool incluirInativos, CancellationToken ct = default);
    Task<Leito?> GetLeitoAsync(int id, CancellationToken ct = default);
    Task<bool> ExisteLeitoAsync(string identificacao, CancellationToken ct = default);
    Task<Internacao?> GetAtivaNoLeitoAsync(int leitoId, CancellationToken ct = default);
    Task<Internacao?> GetAtivaDoAnimalAsync(int animalId, CancellationToken ct = default);
    Task<IReadOnlyList<InternacaoResponse>> ListarAsync(ListarInternacoesQuery filtro, CancellationToken ct = default);
    Task<InternacaoResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task<Internacao?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<int> ContarAtivasAsync(CancellationToken ct = default);
    Task AddLeitoAsync(Leito leito, CancellationToken ct = default);
    Task AddAsync(Internacao internacao, CancellationToken ct = default);
    Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class InternacaoRepository(VetCareContext context) : IInternacaoRepository
{
    private static readonly Expression<Func<Internacao, InternacaoResponse>> ParaResponse = i =>
        new InternacaoResponse(
            i.Id,
            i.AnimalId,
            i.Animal.Nome,
            i.Animal.Especie,
            i.Animal.Alergias,
            i.Animal.TutorId,
            i.Animal.Tutor.Nome,
            i.Animal.Tutor.Telefone,
            i.LeitoId,
            i.Leito.Identificacao,
            i.Veterinario.Usuario.Nome,
            i.DataEntrada,
            i.Motivo,
            i.Status,
            i.DataSaida,
            i.VeterinarioAlta != null ? i.VeterinarioAlta.Usuario.Nome : null,
            i.VeterinarioAlta != null ? i.VeterinarioAlta.Crmv : null,
            i.ResumoAlta);

    // Ocupação derivada da internação ativa (RN10): o leito não guarda "ocupado".
    public async Task<IReadOnlyList<LeitoResponse>> ListarLeitosAsync(bool incluirInativos,
        CancellationToken ct = default) =>
        await context.Leitos.AsNoTracking()
            .Where(l => incluirInativos || l.Ativo)
            .OrderBy(l => l.Identificacao)
            .Select(l => new
            {
                Leito = l,
                Ativa = l.Internacoes.Where(i => i.DataSaida == null)
                    .Select(i => new { i.Id, i.AnimalId, i.Animal.Nome, i.Status })
                    .FirstOrDefault()
            })
            .Select(x => new LeitoResponse(
                x.Leito.Id,
                x.Leito.Identificacao,
                x.Leito.Ativo,
                x.Ativa != null ? x.Ativa.Id : null,
                x.Ativa != null ? x.Ativa.AnimalId : null,
                x.Ativa != null ? x.Ativa.Nome : null,
                x.Ativa != null ? x.Ativa.Status : null))
            .ToListAsync(ct);

    public Task<Leito?> GetLeitoAsync(int id, CancellationToken ct = default) =>
        context.Leitos.FirstOrDefaultAsync(l => l.Id == id, ct);

    public Task<bool> ExisteLeitoAsync(string identificacao, CancellationToken ct = default) =>
        context.Leitos.AnyAsync(l => l.Identificacao == identificacao, ct);

    public Task<Internacao?> GetAtivaNoLeitoAsync(int leitoId, CancellationToken ct = default) =>
        context.Internacoes.Include(i => i.Animal)
            .FirstOrDefaultAsync(i => i.LeitoId == leitoId && i.DataSaida == null, ct);

    public Task<Internacao?> GetAtivaDoAnimalAsync(int animalId, CancellationToken ct = default) =>
        context.Internacoes.Include(i => i.Leito)
            .FirstOrDefaultAsync(i => i.AnimalId == animalId && i.DataSaida == null, ct);

    // Ativas primeiro (pela entrada mais antiga); encerradas da alta mais recente para a mais antiga.
    public async Task<IReadOnlyList<InternacaoResponse>> ListarAsync(ListarInternacoesQuery filtro,
        CancellationToken ct = default)
    {
        var query = context.Internacoes.AsNoTracking();
        if (filtro.Ativas is { } ativas) query = query.Where(i => (i.DataSaida == null) == ativas);
        if (filtro.AnimalId is { } animalId) query = query.Where(i => i.AnimalId == animalId);
        return await query
            .OrderBy(i => i.DataSaida != null).ThenByDescending(i => i.DataSaida).ThenBy(i => i.DataEntrada)
            .Take(100)
            .Select(ParaResponse)
            .ToListAsync(ct);
    }

    public Task<InternacaoResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        context.Internacoes.AsNoTracking().Where(i => i.Id == id).Select(ParaResponse).FirstOrDefaultAsync(ct);

    public Task<Internacao?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Internacoes.FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task<int> ContarAtivasAsync(CancellationToken ct = default) =>
        context.Internacoes.CountAsync(i => i.DataSaida == null, ct);

    public async Task AddLeitoAsync(Leito leito, CancellationToken ct = default) =>
        await context.Leitos.AddAsync(leito, ct);

    public async Task AddAsync(Internacao internacao, CancellationToken ct = default) =>
        await context.Internacoes.AddAsync(internacao, ct);

    // RN10 sob concorrência: duas internações no mesmo leito ao mesmo tempo não passam ambas pela checagem.
    public Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default) =>
        context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
