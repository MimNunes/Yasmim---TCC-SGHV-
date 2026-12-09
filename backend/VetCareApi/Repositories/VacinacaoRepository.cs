using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.Vacinacoes;
using VetCareApi.Models;

namespace VetCareApi.Repositories;

public interface IVacinacaoRepository
{
    Task<IReadOnlyList<VacinacaoResponse>> ListarPorAnimalAsync(int animalId, CancellationToken ct = default);
    Task<VacinacaoResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task<IReadOnlyList<ReforcoPendenteResponse>> ListarReforcosPendentesAsync(DateOnly limite,
        CancellationToken ct = default);
    Task AddAsync(Vacinacao vacinacao, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class VacinacaoRepository(VetCareContext context) : IVacinacaoRepository
{
    // Mais recente primeiro: ordem de leitura da carteira.
    public async Task<IReadOnlyList<VacinacaoResponse>> ListarPorAnimalAsync(int animalId,
        CancellationToken ct = default) =>
        await Projetar(context.Vacinacoes.AsNoTracking()
                .Where(v => v.AnimalId == animalId)
                // Ordena antes de projetar: o EF não traduz ordenação por membro de um record já construído.
                .OrderByDescending(v => v.DataAplicacao).ThenByDescending(v => v.Id))
            .ToListAsync(ct);

    public Task<VacinacaoResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        Projetar(context.Vacinacoes.AsNoTracking().Where(v => v.Id == id)).FirstOrDefaultAsync(ct);

    // RN21: reforço vencendo até o limite (inclui atrasados) e ainda não aplicado — ou seja, sem dose
    // posterior do mesmo imunobiológico no mesmo animal. Só pacientes ativos.
    public async Task<IReadOnlyList<ReforcoPendenteResponse>> ListarReforcosPendentesAsync(DateOnly limite,
        CancellationToken ct = default) =>
        await context.Vacinacoes.AsNoTracking()
            .Where(v => v.DataReforco <= limite && v.Animal.Ativo)
            .Where(v => !v.Animal.Vacinacoes.Any(p => p.Imunobiologico == v.Imunobiologico
                                                      && (p.DataAplicacao > v.DataAplicacao
                                                          || (p.DataAplicacao == v.DataAplicacao && p.Id > v.Id))))
            .OrderBy(v => v.DataReforco).ThenBy(v => v.Animal.Nome)
            .Select(v => new ReforcoPendenteResponse(
                v.Id,
                v.AnimalId,
                v.Animal.Nome,
                v.Animal.Especie,
                v.Animal.TutorId,
                v.Animal.Tutor.Nome,
                v.Animal.Tutor.Telefone,
                v.Imunobiologico,
                v.DataAplicacao,
                v.DataReforco))
            .ToListAsync(ct);

    public async Task AddAsync(Vacinacao vacinacao, CancellationToken ct = default) =>
        await context.Vacinacoes.AddAsync(vacinacao, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);

    // "Reforço aplicado": há dose posterior do mesmo imunobiológico no mesmo animal.
    private static IQueryable<VacinacaoResponse> Projetar(IQueryable<Vacinacao> query) =>
        query.Select(v => new VacinacaoResponse(
            v.Id,
            v.AnimalId,
            v.Imunobiologico,
            v.DataAplicacao,
            v.Lote,
            v.DataReforco,
            v.Observacoes,
            v.Veterinario.Usuario.Nome,
            v.Animal.Vacinacoes.Any(p => p.Imunobiologico == v.Imunobiologico
                                         && (p.DataAplicacao > v.DataAplicacao
                                             || (p.DataAplicacao == v.DataAplicacao && p.Id > v.Id)))));
}
