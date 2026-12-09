using Microsoft.AspNetCore.Identity;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IFuncionarioService
{
    Task<PaginaResponse<FuncionarioResumoResponse>> ListarAsync(ListarFuncionariosQuery filtro, CancellationToken ct = default);
    Task<IReadOnlyList<VeterinarioResponse>> ListarVeterinariosAsync(CancellationToken ct = default);
    Task<FuncionarioResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<FuncionarioResponse> CriarAsync(CriarFuncionarioRequest request, CancellationToken ct = default);
    Task<FuncionarioResponse> AtualizarAsync(int id, SalvarFuncionarioRequest request, int usuarioLogadoId, CancellationToken ct = default);
    Task AlterarSituacaoAsync(int id, bool ativo, int usuarioLogadoId, CancellationToken ct = default);
    Task RedefinirSenhaAsync(int id, RedefinirSenhaRequest request, CancellationToken ct = default);
}

public class FuncionarioService(
    IFuncionarioRepository funcionarios,
    IRefreshTokenRepository refreshTokens,
    UserManager<Usuario> userManager,
    TimeProvider tempo) : IFuncionarioService
{
    public Task<PaginaResponse<FuncionarioResumoResponse>> ListarAsync(ListarFuncionariosQuery filtro,
        CancellationToken ct = default) => funcionarios.ListarAsync(filtro, ct);

    public Task<IReadOnlyList<VeterinarioResponse>> ListarVeterinariosAsync(CancellationToken ct = default) =>
        funcionarios.ListarVeterinariosAtivosAsync(ct);

    public async Task<FuncionarioResponse> ObterAsync(int id, CancellationToken ct = default)
    {
        var detalhe = await funcionarios.GetDetalheAsync(id, ct) ?? throw NaoEncontrado();
        return detalhe.Funcionario.ToResponse(detalhe.Perfil);
    }

    public async Task<FuncionarioResponse> CriarAsync(CriarFuncionarioRequest request, CancellationToken ct = default)
    {
        await ValidarUnicidadeAsync(request, usuarioId: null, funcionarioId: null, ct);
        var agora = tempo.GetUtcNow().UtcDateTime;

        // Usuario (login), perfil e Funcionario são gravados juntos ou nenhum é.
        await using var transacao = await funcionarios.IniciarTransacaoAsync(ct);

        var usuario = request.ToUsuario(agora);
        Verificar(await userManager.CreateAsync(usuario, request.Senha));
        Verificar(await userManager.AddToRoleAsync(usuario, request.Perfil));

        var funcionario = request.ToEntity(usuario.Id, agora);
        await funcionarios.AddAsync(funcionario, ct);
        await funcionarios.SaveChangesAsync(ct);

        await transacao.CommitAsync(ct);
        return await ObterAsync(funcionario.Id, ct);
    }

    public async Task<FuncionarioResponse> AtualizarAsync(int id, SalvarFuncionarioRequest request, int usuarioLogadoId,
        CancellationToken ct = default)
    {
        var funcionario = await funcionarios.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        var usuario = funcionario.Usuario;
        await ValidarUnicidadeAsync(request, usuario.Id, funcionario.Id, ct);

        var perfisAtuais = await userManager.GetRolesAsync(usuario);

        // Impede que o administrador tire o próprio acesso e deixe o sistema sem quem o gerencie.
        if (usuario.Id == usuarioLogadoId && perfisAtuais.Contains(Perfis.Administrador)
                                          && request.Perfil != Perfis.Administrador)
            throw new RegraNegocioException("Você não pode remover o seu próprio perfil de administrador.");

        await using var transacao = await funcionarios.IniciarTransacaoAsync(ct);

        usuario.Nome = request.Nome.Trim();
        usuario.Cpf = Documentos.SomenteDigitos(request.Cpf);
        var email = FuncionarioMappings.NormalizarEmail(request.Email);
        if (!string.Equals(usuario.Email, email, StringComparison.OrdinalIgnoreCase))
        {
            Verificar(await userManager.SetEmailAsync(usuario, email));
            Verificar(await userManager.SetUserNameAsync(usuario, email));
        }

        // A mudança de perfil vale a partir do próximo token (no máximo ExpirationMinutes).
        if (perfisAtuais.Count != 1 || perfisAtuais[0] != request.Perfil)
        {
            Verificar(await userManager.RemoveFromRolesAsync(usuario, perfisAtuais));
            Verificar(await userManager.AddToRoleAsync(usuario, request.Perfil));
        }

        request.AplicarEm(funcionario);
        await funcionarios.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);

        return await ObterAsync(id, ct);
    }

    // RN19: inativar não exclui nada; o usuário perde o acesso na hora (ver OnTokenValidated no Program.cs).
    public async Task AlterarSituacaoAsync(int id, bool ativo, int usuarioLogadoId, CancellationToken ct = default)
    {
        var funcionario = await funcionarios.GetByIdAsync(id, ct) ?? throw NaoEncontrado();

        if (!ativo && funcionario.UsuarioId == usuarioLogadoId)
            throw new RegraNegocioException("Você não pode inativar o seu próprio usuário.");

        funcionario.Usuario.Ativo = ativo;
        if (!ativo)
            await refreshTokens.RevogarTodosDoUsuarioAsync(funcionario.UsuarioId, tempo.GetUtcNow().UtcDateTime, ct);
        await funcionarios.SaveChangesAsync(ct);
    }

    // Senha definida pelo administrador (ex.: esquecimento). Encerra as sessões abertas e desbloqueia a conta.
    public async Task RedefinirSenhaAsync(int id, RedefinirSenhaRequest request, CancellationToken ct = default)
    {
        var funcionario = await funcionarios.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        var usuario = funcionario.Usuario;

        await using var transacao = await funcionarios.IniciarTransacaoAsync(ct);
        Verificar(await userManager.RemovePasswordAsync(usuario));
        Verificar(await userManager.AddPasswordAsync(usuario, request.NovaSenha));
        Verificar(await userManager.SetLockoutEndDateAsync(usuario, null));
        Verificar(await userManager.ResetAccessFailedCountAsync(usuario));
        await refreshTokens.RevogarTodosDoUsuarioAsync(usuario.Id, tempo.GetUtcNow().UtcDateTime, ct);
        await transacao.CommitAsync(ct);
    }

    private async Task ValidarUnicidadeAsync(SalvarFuncionarioRequest request, int? usuarioId, int? funcionarioId,
        CancellationToken ct)
    {
        if (await funcionarios.ExisteCpfAsync(Documentos.SomenteDigitos(request.Cpf), usuarioId, ct))
            throw new ConflitoException("Já existe um usuário cadastrado com este CPF.");

        var crmv = FuncionarioMappings.NormalizarCrmv(request.Crmv);
        if (crmv is not null && await funcionarios.ExisteCrmvAsync(crmv, funcionarioId, ct))
            throw new ConflitoException("Já existe um funcionário cadastrado com este CRMV.");
    }

    // Converte erros do Identity (mensagens em IdentityMensagensPtBr) em exceções de domínio.
    private static void Verificar(IdentityResult resultado)
    {
        if (resultado.Succeeded) return;

        if (resultado.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail)
                                      or nameof(IdentityErrorDescriber.DuplicateUserName)))
            throw new ConflitoException("Já existe um usuário com este e-mail.");

        throw new RegraNegocioException(string.Join(" ", resultado.Errors.Select(e => e.Description)));
    }

    private static NaoEncontradoException NaoEncontrado() => new("Funcionário não encontrado.");
}
