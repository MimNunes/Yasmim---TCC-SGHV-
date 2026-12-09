using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.AreaTutor;
using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.Mappings;

namespace VetCareApi.Repositories;

// Consultas da área do tutor: todas filtram pelo tutor identificado no token.
public interface IAreaTutorRepository
{
    Task<bool> AnimalPertenceAoTutorAsync(int animalId, int tutorId, CancellationToken ct = default);
    Task<bool> ConsultaPertenceAoTutorAsync(int consultaId, int tutorId, CancellationToken ct = default);
    Task<IReadOnlyList<ConsultaResponse>> ListarConsultasAsync(int tutorId, CancellationToken ct = default);
    Task<IReadOnlyList<AtendimentoTutorResponse>> ListarAtendimentosAsync(int animalId,
        CancellationToken ct = default);
}

public class AreaTutorRepository(VetCareContext context) : IAreaTutorRepository
{
    // Limite da lista: as consultas futuras e as mais recentes bastam para o tutor.
    private const int MaximoConsultas = 100;

    public Task<bool> AnimalPertenceAoTutorAsync(int animalId, int tutorId, CancellationToken ct = default) =>
        context.Animais.AnyAsync(a => a.Id == animalId && a.TutorId == tutorId && a.Ativo, ct);

    public Task<bool> ConsultaPertenceAoTutorAsync(int consultaId, int tutorId, CancellationToken ct = default) =>
        context.Consultas.AnyAsync(c => c.Id == consultaId && c.Animal.TutorId == tutorId, ct);

    public async Task<IReadOnlyList<ConsultaResponse>> ListarConsultasAsync(int tutorId,
        CancellationToken ct = default) =>
        await context.Consultas.AsNoTracking()
            .Where(c => c.Animal.TutorId == tutorId && c.Animal.Ativo)
            .OrderByDescending(c => c.DataHora)
            .Take(MaximoConsultas)
            .Select(ConsultaMappings.ParaResponse)
            .ToListAsync(ct);

    // Só atendimentos encerrados: o registro em andamento ainda pode mudar.
    public async Task<IReadOnlyList<AtendimentoTutorResponse>> ListarAtendimentosAsync(int animalId,
        CancellationToken ct = default) =>
        await context.Prontuarios.AsNoTracking()
            .Where(p => p.Consulta.AnimalId == animalId && p.DataEncerramento != null)
            .OrderByDescending(p => p.Consulta.DataHora)
            .Select(p => new AtendimentoTutorResponse(
                p.Id,
                p.Consulta.DataHora,
                p.Consulta.Tipo,
                p.Veterinario.Usuario.Nome,
                p.DataEncerramento!.Value,
                p.Diagnostico,
                p.Tratamento,
                p.RetornoConsulta != null ? p.RetornoConsulta.DataHora : null))
            .ToListAsync(ct);
}
