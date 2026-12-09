using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using VetCareApi.Context;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Tutores;
using VetCareApi.Models;
using VetCareApi.Utils;

namespace VetCareApi.Repositories;

public interface ITutorRepository
{
    Task<PaginaResponse<TutorResumoResponse>> ListarAsync(ListarTutoresQuery filtro, CancellationToken ct = default);
    Task<Tutor?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Tutor?> GetByIdComAnimaisAsync(int id, CancellationToken ct = default);
    Task<int?> GetIdPorUsuarioAsync(int usuarioId, CancellationToken ct = default);
    Task<bool> ExisteCpfDeUsuarioAsync(string cpf, int? ignorarUsuarioId, CancellationToken ct = default);
    Task<IDbContextTransaction> IniciarTransacaoAsync(CancellationToken ct = default);
    Task<bool> ExisteCpfAsync(string cpf, int? ignorarId = null, CancellationToken ct = default);
    Task<int> ContarAtivosAsync(CancellationToken ct = default);
    Task AddAsync(Tutor tutor, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class TutorRepository(VetCareContext context) : ITutorRepository
{
    public async Task<PaginaResponse<TutorResumoResponse>> ListarAsync(ListarTutoresQuery filtro,
        CancellationToken ct = default)
    {
        var query = context.Tutores.AsNoTracking();

        if (!filtro.IncluirInativos) query = query.Where(t => t.Ativo);

        if (!string.IsNullOrWhiteSpace(filtro.Busca))
        {
            var termo = filtro.Busca.Trim();
            var digitos = Documentos.SomenteDigitos(termo);
            query = query.Where(t => t.Nome.Contains(termo)
                                     || (digitos.Length > 0 && (t.Cpf.Contains(digitos) || t.Telefone.Contains(digitos))));
        }

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderBy(t => t.Nome)
            .Skip((filtro.Pagina - 1) * filtro.TamanhoPagina)
            .Take(filtro.TamanhoPagina)
            .Select(TutorMappings.ParaResumo)
            .ToListAsync(ct);

        return new PaginaResponse<TutorResumoResponse>(itens, total, filtro.Pagina, filtro.TamanhoPagina);
    }

    // Com tracking e com o login (área do tutor): usado para edição, inativação e validação de vínculo.
    public Task<Tutor?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Tutores.Include(t => t.Usuario).FirstOrDefaultAsync(t => t.Id == id, ct);

    // Área do tutor: o responsável é identificado pelo login do token, nunca por um id vindo da requisição.
    public Task<int?> GetIdPorUsuarioAsync(int usuarioId, CancellationToken ct = default) =>
        context.Tutores.Where(t => t.UsuarioId == usuarioId && t.Ativo).Select(t => (int?)t.Id)
            .FirstOrDefaultAsync(ct);

    // O CPF do login é único entre todos os usuários (funcionários e tutores).
    public Task<bool> ExisteCpfDeUsuarioAsync(string cpf, int? ignorarUsuarioId, CancellationToken ct = default) =>
        context.Users.AnyAsync(u => u.Cpf == cpf && u.Id != ignorarUsuarioId, ct);

    public Task<IDbContextTransaction> IniciarTransacaoAsync(CancellationToken ct = default) =>
        context.Database.BeginTransactionAsync(ct);

    public Task<Tutor?> GetByIdComAnimaisAsync(int id, CancellationToken ct = default) =>
        context.Tutores
            .AsNoTracking()
            .Include(t => t.Animais)
            .FirstOrDefaultAsync(t => t.Id == id, ct);

    public Task<int> ContarAtivosAsync(CancellationToken ct = default) =>
        context.Tutores.CountAsync(t => t.Ativo, ct);

    public Task<bool> ExisteCpfAsync(string cpf, int? ignorarId = null, CancellationToken ct = default) =>
        context.Tutores.AnyAsync(t => t.Cpf == cpf && t.Id != ignorarId, ct);

    public async Task AddAsync(Tutor tutor, CancellationToken ct = default) =>
        await context.Tutores.AddAsync(tutor, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
