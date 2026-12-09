using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Receituarios;
using VetCareApi.Models;

namespace VetCareApi.Repositories;

public interface IReceituarioRepository
{
    Task<IReadOnlyList<ReceituarioResumoResponse>> ListarAsync(ListarReceituariosQuery filtro,
        CancellationToken ct = default);
    Task<ReceituarioResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task AddAsync(Receituario receituario, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class ReceituarioRepository(VetCareContext context) : IReceituarioRepository
{
    public async Task<IReadOnlyList<ReceituarioResumoResponse>> ListarAsync(ListarReceituariosQuery filtro,
        CancellationToken ct = default)
    {
        var query = context.Receituarios.AsNoTracking();
        if (filtro.ProntuarioId is { } prontuarioId) query = query.Where(r => r.ProntuarioId == prontuarioId);
        if (filtro.AnimalId is { } animalId) query = query.Where(r => r.Prontuario.Consulta.AnimalId == animalId);
        return await query.OrderByDescending(r => r.DataEmissao).Select(ReceituarioMappings.ParaResumo).ToListAsync(ct);
    }

    public Task<ReceituarioResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        context.Receituarios.AsNoTracking().Where(r => r.Id == id).Select(ReceituarioMappings.ParaResponse)
            .FirstOrDefaultAsync(ct);

    public async Task AddAsync(Receituario receituario, CancellationToken ct = default) =>
        await context.Receituarios.AddAsync(receituario, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
