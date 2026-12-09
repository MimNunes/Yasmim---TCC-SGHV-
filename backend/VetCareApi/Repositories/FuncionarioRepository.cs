using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using VetCareApi.Context;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Models;
using VetCareApi.Utils;

namespace VetCareApi.Repositories;

public interface IFuncionarioRepository
{
    Task<PaginaResponse<FuncionarioResumoResponse>> ListarAsync(ListarFuncionariosQuery filtro, CancellationToken ct = default);
    Task<IReadOnlyList<VeterinarioResponse>> ListarVeterinariosAtivosAsync(CancellationToken ct = default);
    Task<(Funcionario Funcionario, string Perfil)?> GetDetalheAsync(int id, CancellationToken ct = default);
    Task<Funcionario?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<bool> ExisteCpfAsync(string cpf, int? ignorarUsuarioId = null, CancellationToken ct = default);
    Task<bool> ExisteCrmvAsync(string crmv, int? ignorarId = null, CancellationToken ct = default);
    Task<bool> ExisteParaUsuarioAsync(int usuarioId, CancellationToken ct = default);
    Task<bool> EhVeterinarioAtivoAsync(int funcionarioId, CancellationToken ct = default);
    Task<int?> GetIdVeterinarioAtivoPorUsuarioAsync(int usuarioId, CancellationToken ct = default);
    Task AddAsync(Funcionario funcionario, CancellationToken ct = default);
    Task<IDbContextTransaction> IniciarTransacaoAsync(CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class FuncionarioRepository(VetCareContext context) : IFuncionarioRepository
{
    // Funcionário + usuário + nome do perfil (role do Identity). Cada funcionário tem exatamente um perfil.
    // Include não age sobre projeções: o Usuario vem como membro próprio e é ligado em Montar().
    private IQueryable<FuncionarioComPerfil> ComPerfil() =>
        from f in context.Funcionarios.AsNoTracking()
        join ur in context.UserRoles on f.UsuarioId equals ur.UserId
        join r in context.Roles on ur.RoleId equals r.Id
        select new FuncionarioComPerfil { Funcionario = f, Usuario = f.Usuario, Perfil = r.Name! };

    private static Funcionario Montar(FuncionarioComPerfil x)
    {
        x.Funcionario.Usuario = x.Usuario;
        return x.Funcionario;
    }

    public async Task<PaginaResponse<FuncionarioResumoResponse>> ListarAsync(ListarFuncionariosQuery filtro,
        CancellationToken ct = default)
    {
        var query = ComPerfil();

        if (!filtro.IncluirInativos) query = query.Where(x => x.Usuario.Ativo);
        if (!string.IsNullOrWhiteSpace(filtro.Perfil)) query = query.Where(x => x.Perfil == filtro.Perfil);

        if (!string.IsNullOrWhiteSpace(filtro.Busca))
        {
            var termo = filtro.Busca.Trim();
            var digitos = Documentos.SomenteDigitos(termo);
            query = query.Where(x => x.Usuario.Nome.Contains(termo)
                                     || x.Usuario.Email!.Contains(termo)
                                     || x.Funcionario.Cargo.Contains(termo)
                                     || (x.Funcionario.Crmv != null && x.Funcionario.Crmv.Contains(termo))
                                     || (digitos.Length > 0 && x.Usuario.Cpf.Contains(digitos)));
        }

        var total = await query.CountAsync(ct);
        var pagina = await query
            .OrderBy(x => x.Usuario.Nome)
            .Skip((filtro.Pagina - 1) * filtro.TamanhoPagina)
            .Take(filtro.TamanhoPagina)
            .ToListAsync(ct);

        return new PaginaResponse<FuncionarioResumoResponse>(
            [.. pagina.Select(x => Montar(x).ToResumo(x.Perfil))], total, filtro.Pagina, filtro.TamanhoPagina);
    }

    public async Task<IReadOnlyList<VeterinarioResponse>> ListarVeterinariosAtivosAsync(CancellationToken ct = default)
    {
        var veterinarios = await ComPerfil()
            .Where(x => x.Perfil == Perfis.Veterinario && x.Usuario.Ativo)
            .OrderBy(x => x.Usuario.Nome)
            .ToListAsync(ct);
        return [.. veterinarios.Select(x => Montar(x).ToVeterinario())];
    }

    public async Task<(Funcionario Funcionario, string Perfil)?> GetDetalheAsync(int id, CancellationToken ct = default)
    {
        var x = await ComPerfil().FirstOrDefaultAsync(c => c.Funcionario.Id == id, ct);
        return x is null ? null : (Montar(x), x.Perfil);
    }

    // Com tracking e com o Usuario: usado na edição, inativação e troca de senha.
    public Task<Funcionario?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Funcionarios.Include(f => f.Usuario).FirstOrDefaultAsync(f => f.Id == id, ct);

    // O CPF fica no Usuario, que também pode ser de um tutor com login.
    public Task<bool> ExisteCpfAsync(string cpf, int? ignorarUsuarioId = null, CancellationToken ct = default) =>
        context.Users.AnyAsync(u => u.Cpf == cpf && u.Id != ignorarUsuarioId, ct);

    public Task<bool> ExisteCrmvAsync(string crmv, int? ignorarId = null, CancellationToken ct = default) =>
        context.Funcionarios.AnyAsync(f => f.Crmv == crmv && f.Id != ignorarId, ct);

    public Task<bool> ExisteParaUsuarioAsync(int usuarioId, CancellationToken ct = default) =>
        context.Funcionarios.AnyAsync(f => f.UsuarioId == usuarioId, ct);

    public Task<bool> EhVeterinarioAtivoAsync(int funcionarioId, CancellationToken ct = default) =>
        ComPerfil().AnyAsync(x => x.Funcionario.Id == funcionarioId && x.Perfil == Perfis.Veterinario
                                  && x.Usuario.Ativo, ct);

    // RN07: o usuário logado só registra prontuário se for funcionário com perfil Veterinario e ativo.
    public Task<int?> GetIdVeterinarioAtivoPorUsuarioAsync(int usuarioId, CancellationToken ct = default) =>
        ComPerfil()
            .Where(x => x.Usuario.Id == usuarioId && x.Perfil == Perfis.Veterinario && x.Usuario.Ativo)
            .Select(x => (int?)x.Funcionario.Id)
            .FirstOrDefaultAsync(ct);

    public async Task AddAsync(Funcionario funcionario, CancellationToken ct = default) =>
        await context.Funcionarios.AddAsync(funcionario, ct);

    // O UserManager usa o mesmo DbContext (scoped): a transação cobre Usuario, roles e Funcionario.
    public Task<IDbContextTransaction> IniciarTransacaoAsync(CancellationToken ct = default) =>
        context.Database.BeginTransactionAsync(ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);

    private sealed class FuncionarioComPerfil
    {
        public Funcionario Funcionario { get; init; } = null!;
        public Usuario Usuario { get; init; } = null!;
        public string Perfil { get; init; } = string.Empty;
    }
}
