using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Models;
using VetCareApi.Utils;

namespace VetCareApi.Repositories;

public interface IAnimalRepository
{
    Task<PaginaResponse<AnimalResumoResponse>> ListarAsync(ListarAnimaisQuery filtro, CancellationToken ct = default);
    Task<Animal?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<bool> ExisteMicrochipAsync(string microchip, int? ignorarId = null, CancellationToken ct = default);
    Task<int> ContarAtivosAsync(CancellationToken ct = default);
    Task AddAsync(Animal animal, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class AnimalRepository(VetCareContext context) : IAnimalRepository
{
    public async Task<PaginaResponse<AnimalResumoResponse>> ListarAsync(ListarAnimaisQuery filtro,
        CancellationToken ct = default)
    {
        var query = context.Animais.AsNoTracking();

        if (!filtro.IncluirInativos) query = query.Where(a => a.Ativo);
        if (filtro.TutorId is { } tutorId) query = query.Where(a => a.TutorId == tutorId);

        if (!string.IsNullOrWhiteSpace(filtro.Busca))
        {
            var termo = filtro.Busca.Trim();
            var digitos = Documentos.SomenteDigitos(termo);
            query = query.Where(a => a.Nome.Contains(termo)
                                     || a.Especie.Contains(termo)
                                     || (a.Raca != null && a.Raca.Contains(termo))
                                     || (a.Microchip != null && a.Microchip.Contains(termo))
                                     || a.Tutor.Nome.Contains(termo)
                                     // CPF do tutor: localizar o animal pelo documento do responsável.
                                     || (digitos.Length >= 3 && a.Tutor.Cpf.Contains(digitos)));
        }

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderBy(a => a.Nome)
            .Skip((filtro.Pagina - 1) * filtro.TamanhoPagina)
            .Take(filtro.TamanhoPagina)
            .Select(AnimalMappings.ParaResumo)
            .ToListAsync(ct);

        return new PaginaResponse<AnimalResumoResponse>(itens, total, filtro.Pagina, filtro.TamanhoPagina);
    }

    // Com tracking e com o tutor: usado em leitura detalhada, edição e inativação.
    public Task<Animal?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Animais
            .Include(a => a.Tutor)
            .FirstOrDefaultAsync(a => a.Id == id, ct);

    public Task<int> ContarAtivosAsync(CancellationToken ct = default) =>
        context.Animais.CountAsync(a => a.Ativo, ct);

    public Task<bool> ExisteMicrochipAsync(string microchip, int? ignorarId = null, CancellationToken ct = default) =>
        context.Animais.AnyAsync(a => a.Microchip == microchip && a.Id != ignorarId, ct);

    public async Task AddAsync(Animal animal, CancellationToken ct = default) =>
        await context.Animais.AddAsync(animal, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
