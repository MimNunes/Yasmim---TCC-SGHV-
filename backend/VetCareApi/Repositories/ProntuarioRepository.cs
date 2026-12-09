using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Prontuarios;
using VetCareApi.Models;

namespace VetCareApi.Repositories;

public interface IProntuarioRepository
{
    Task<IReadOnlyList<ProntuarioResumoResponse>> ListarPorAnimalAsync(int animalId, CancellationToken ct = default);
    Task<ProntuarioResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task<Prontuario?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<bool> ExisteParaConsultaAsync(int consultaId, CancellationToken ct = default);
    Task AddAsync(Prontuario prontuario, CancellationToken ct = default);
    Task AddAditamentoAsync(AditamentoProntuario aditamento, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class ProntuarioRepository(VetCareContext context) : IProntuarioRepository
{
    // Mais recente primeiro: é a ordem de leitura do histórico clínico.
    public async Task<IReadOnlyList<ProntuarioResumoResponse>> ListarPorAnimalAsync(int animalId,
        CancellationToken ct = default) =>
        await context.Prontuarios.AsNoTracking()
            .Where(p => p.Consulta.AnimalId == animalId)
            .OrderByDescending(p => p.Consulta.DataHora)
            .Select(ProntuarioMappings.ParaResumo)
            .ToListAsync(ct);

    public Task<ProntuarioResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        context.Prontuarios.AsNoTracking().Where(p => p.Id == id).Select(ProntuarioMappings.ParaResponse)
            .FirstOrDefaultAsync(ct);

    // Com tracking e com a consulta: o encerramento muda o status dela e agenda o retorno (RN22).
    public Task<Prontuario?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Prontuarios.Include(p => p.Consulta).FirstOrDefaultAsync(p => p.Id == id, ct);

    public Task<bool> ExisteParaConsultaAsync(int consultaId, CancellationToken ct = default) =>
        context.Prontuarios.AnyAsync(p => p.ConsultaId == consultaId, ct);

    public async Task AddAsync(Prontuario prontuario, CancellationToken ct = default) =>
        await context.Prontuarios.AddAsync(prontuario, ct);

    public async Task AddAditamentoAsync(AditamentoProntuario aditamento, CancellationToken ct = default) =>
        await context.AditamentosProntuario.AddAsync(aditamento, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
