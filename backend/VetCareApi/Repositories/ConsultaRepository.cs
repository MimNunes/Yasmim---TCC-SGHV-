using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using VetCareApi.Context;
using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Models;
using VetCareApi.Models.Enums;

namespace VetCareApi.Repositories;

public interface IConsultaRepository
{
    Task<IReadOnlyList<ConsultaResponse>> ListarAsync(DateTime inicioUtc, DateTime fimUtc, ListarConsultasQuery filtro,
        CancellationToken ct = default);
    Task<ConsultaResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task<Consulta?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Consulta?> BuscarConflitoAsync(int veterinarioId, DateTime inicioUtc, DateTime fimUtc, int? ignorarId,
        CancellationToken ct = default);
    Task<int> ContarNoPeriodoAsync(DateTime inicioUtc, DateTime fimUtc, CancellationToken ct = default);
    Task AddAsync(Consulta consulta, CancellationToken ct = default);
    Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class ConsultaRepository(VetCareContext context) : IConsultaRepository
{
    public async Task<IReadOnlyList<ConsultaResponse>> ListarAsync(DateTime inicioUtc, DateTime fimUtc,
        ListarConsultasQuery filtro, CancellationToken ct = default)
    {
        var query = context.Consultas.AsNoTracking()
            .Where(c => c.DataHora >= inicioUtc && c.DataHora < fimUtc);

        if (!filtro.IncluirCanceladas) query = query.Where(c => c.Status != StatusConsulta.Cancelada);
        if (filtro.VeterinarioId is { } vet) query = query.Where(c => c.VeterinarioId == vet);
        if (filtro.AnimalId is { } animal) query = query.Where(c => c.AnimalId == animal);

        return await query.OrderBy(c => c.DataHora).Select(ConsultaMappings.ParaResponse).ToListAsync(ct);
    }

    public Task<ConsultaResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        context.Consultas.AsNoTracking().Where(c => c.Id == id).Select(ConsultaMappings.ParaResponse)
            .FirstOrDefaultAsync(ct);

    // Com tracking: usado para reagendar, confirmar e cancelar. O prontuário indica atendimento iniciado.
    public Task<Consulta?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Consultas.Include(c => c.Prontuario).FirstOrDefaultAsync(c => c.Id == id, ct);

    // RN04: há sobreposição quando uma começa antes de a outra terminar, nos dois sentidos.
    // Encostar (uma termina às 14:30 e a outra começa às 14:30) não é conflito.
    public Task<Consulta?> BuscarConflitoAsync(int veterinarioId, DateTime inicioUtc, DateTime fimUtc, int? ignorarId,
        CancellationToken ct = default) =>
        context.Consultas
            .Where(c => c.VeterinarioId == veterinarioId
                        && c.Id != ignorarId
                        && c.Status != StatusConsulta.Cancelada
                        && c.DataHora < fimUtc
                        && c.DataHora.AddMinutes(c.DuracaoMinutos) > inicioUtc)
            .OrderBy(c => c.DataHora)
            .FirstOrDefaultAsync(ct);

    public Task<int> ContarNoPeriodoAsync(DateTime inicioUtc, DateTime fimUtc, CancellationToken ct = default) =>
        context.Consultas.CountAsync(c => c.DataHora >= inicioUtc && c.DataHora < fimUtc
                                          && c.Status != StatusConsulta.Cancelada, ct);

    public async Task AddAsync(Consulta consulta, CancellationToken ct = default) =>
        await context.Consultas.AddAsync(consulta, ct);

    // Serializável: duas pessoas agendando o mesmo horário ao mesmo tempo não passam ambas pela checagem
    // da RN04 — a segunda espera a primeira terminar e então enxerga o conflito.
    public Task<IDbContextTransaction> IniciarTransacaoSerializavelAsync(CancellationToken ct = default) =>
        context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
