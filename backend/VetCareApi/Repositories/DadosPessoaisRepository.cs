using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Models;
using VetCareApi.Models.Enums;

namespace VetCareApi.Repositories;

// LGPD: consultas usadas na exportação e na anonimização dos dados de um tutor.
public interface IDadosPessoaisRepository
{
    Task<List<int>> ListarIdsDosAnimaisAsync(int tutorId, CancellationToken ct = default);
    Task<List<Animal>> ListarAnimaisAsync(int tutorId, CancellationToken ct = default);
    Task<IReadOnlyList<ConsultaResponse>> ListarConsultasAsync(int tutorId, CancellationToken ct = default);
    Task<bool> TemSaldoDevedorAsync(int tutorId, CancellationToken ct = default);
    Task<bool> TemConsultaPendenteAsync(int tutorId, CancellationToken ct = default);
    Task<bool> TemInternacaoAtivaAsync(int tutorId, CancellationToken ct = default);
}

public class DadosPessoaisRepository(VetCareContext context) : IDadosPessoaisRepository
{
    public Task<List<int>> ListarIdsDosAnimaisAsync(int tutorId, CancellationToken ct = default) =>
        context.Animais.Where(a => a.TutorId == tutorId).OrderBy(a => a.Nome).Select(a => a.Id).ToListAsync(ct);

    // Com tracking: a anonimização inativa os animais.
    public Task<List<Animal>> ListarAnimaisAsync(int tutorId, CancellationToken ct = default) =>
        context.Animais.Where(a => a.TutorId == tutorId).ToListAsync(ct);

    // Todas as consultas, inclusive as de animais inativos (a cópia dos dados é completa).
    public async Task<IReadOnlyList<ConsultaResponse>> ListarConsultasAsync(int tutorId,
        CancellationToken ct = default) =>
        await context.Consultas.AsNoTracking()
            .Where(c => c.Animal.TutorId == tutorId)
            .OrderByDescending(c => c.DataHora)
            .Select(ConsultaMappings.ParaResponse)
            .ToListAsync(ct);

    public Task<bool> TemSaldoDevedorAsync(int tutorId, CancellationToken ct = default) =>
        context.Cobrancas.AnyAsync(c => c.TutorId == tutorId
                                        && (c.Itens.Sum(i => (decimal?)(i.Quantidade * i.ValorUnitario)) ?? 0)
                                        - c.Desconto
                                        - (c.Pagamentos.Sum(p => (decimal?)p.Valor) ?? 0) > 0, ct);

    // Consulta agendada ou confirmada, ainda não realizada nem cancelada.
    public Task<bool> TemConsultaPendenteAsync(int tutorId, CancellationToken ct = default) =>
        context.Consultas.AnyAsync(c => c.Animal.TutorId == tutorId
                                        && (c.Status == StatusConsulta.Agendada
                                            || c.Status == StatusConsulta.Confirmada), ct);

    public Task<bool> TemInternacaoAtivaAsync(int tutorId, CancellationToken ct = default) =>
        context.Internacoes.AnyAsync(i => i.Animal.TutorId == tutorId && i.DataSaida == null, ct);
}
