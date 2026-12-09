using Microsoft.AspNetCore.Identity;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Tutores;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface ITutorService
{
    Task<PaginaResponse<TutorResumoResponse>> ListarAsync(ListarTutoresQuery filtro, CancellationToken ct = default);
    Task<TutorResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<TutorResponse> CriarAsync(SalvarTutorRequest request, CancellationToken ct = default);
    Task<TutorResponse> AtualizarAsync(int id, SalvarTutorRequest request, CancellationToken ct = default);
    Task AlterarSituacaoAsync(int id, bool ativo, CancellationToken ct = default);
    Task<TutorResponse> DefinirAcessoAsync(int id, DefinirAcessoTutorRequest request, CancellationToken ct = default);
}

public class TutorService(
    ITutorRepository tutores,
    IRefreshTokenRepository refreshTokens,
    UserManager<Usuario> userManager,
    TimeProvider tempo) : ITutorService
{
    private const string CpfDuplicado = "Já existe um responsável cadastrado com este CPF.";

    public Task<PaginaResponse<TutorResumoResponse>> ListarAsync(ListarTutoresQuery filtro,
        CancellationToken ct = default) => tutores.ListarAsync(filtro, ct);

    public async Task<TutorResponse> ObterAsync(int id, CancellationToken ct = default)
    {
        var tutor = await tutores.GetByIdComAnimaisAsync(id, ct) ?? throw NaoEncontrado();
        return tutor.ToResponse();
    }

    public async Task<TutorResponse> CriarAsync(SalvarTutorRequest request, CancellationToken ct = default)
    {
        // RN02: CPF único por tutor.
        if (await tutores.ExisteCpfAsync(Documentos.SomenteDigitos(request.Cpf), ct: ct))
            throw new ConflitoException(CpfDuplicado);

        var tutor = request.ToEntity(tempo.GetUtcNow().UtcDateTime);
        await tutores.AddAsync(tutor, ct);
        await tutores.SaveChangesAsync(ct);
        return tutor.ToResponse();
    }

    public async Task<TutorResponse> AtualizarAsync(int id, SalvarTutorRequest request, CancellationToken ct = default)
    {
        var tutor = await tutores.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirNaoAnonimizado(tutor);

        // RN02 também na edição: o CPF pode ser corrigido, mas não para um já usado.
        if (await tutores.ExisteCpfAsync(Documentos.SomenteDigitos(request.Cpf), ignorarId: id, ct))
            throw new ConflitoException(CpfDuplicado);

        await using var transacao = await tutores.IniciarTransacaoAsync(ct);
        request.AplicarEm(tutor);

        // Com acesso à área do tutor, o login acompanha o cadastro (nome, CPF e e-mail).
        if (tutor.Usuario is { } usuario)
        {
            if (tutor.Email is null)
                throw new RegraNegocioException(
                    "O e-mail é o login do responsável na área do tutor e não pode ficar em branco.");
            await GarantirCpfLivreAsync(tutor.Cpf, usuario.Id, ct);

            usuario.Nome = tutor.Nome;
            usuario.Cpf = tutor.Cpf;
            if (!string.Equals(usuario.Email, tutor.Email, StringComparison.OrdinalIgnoreCase))
            {
                Verificar(await userManager.SetEmailAsync(usuario, tutor.Email));
                Verificar(await userManager.SetUserNameAsync(usuario, tutor.Email));
            }
        }

        await tutores.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return (await tutores.GetByIdComAnimaisAsync(id, ct))!.ToResponse();
    }

    // Sem exclusão física: o tutor inativo some das buscas, mas o histórico dos animais é preservado.
    // RN19: com o cadastro inativo, o login do tutor também perde o acesso na hora.
    public async Task AlterarSituacaoAsync(int id, bool ativo, CancellationToken ct = default)
    {
        var tutor = await tutores.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirNaoAnonimizado(tutor);
        tutor.Ativo = ativo;
        if (tutor.Usuario is { } usuario)
        {
            usuario.Ativo = ativo;
            if (!ativo)
                await refreshTokens.RevogarTodosDoUsuarioAsync(usuario.Id, tempo.GetUtcNow().UtcDateTime, ct);
        }
        await tutores.SaveChangesAsync(ct);
    }

    // Área do tutor: o atendente cria o login do responsável (perfil Tutor) com o e-mail do cadastro e uma senha
    // inicial; sem envio de e-mail (RF12), a senha é informada pessoalmente. Com acesso já criado, redefine a senha,
    // encerra as sessões abertas e desbloqueia a conta.
    public async Task<TutorResponse> DefinirAcessoAsync(int id, DefinirAcessoTutorRequest request,
        CancellationToken ct = default)
    {
        var tutor = await tutores.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirNaoAnonimizado(tutor);
        if (!tutor.Ativo)
            throw new RegraNegocioException("O responsável está inativo e não pode receber acesso.");
        if (tutor.Email is null)
            throw new RegraNegocioException(
                "Cadastre o e-mail do responsável antes de criar o acesso: ele é o login da área do tutor.");

        await using var transacao = await tutores.IniciarTransacaoAsync(ct);

        if (tutor.Usuario is { } usuario)
        {
            Verificar(await userManager.RemovePasswordAsync(usuario));
            Verificar(await userManager.AddPasswordAsync(usuario, request.Senha));
            Verificar(await userManager.SetLockoutEndDateAsync(usuario, null));
            Verificar(await userManager.ResetAccessFailedCountAsync(usuario));
            await refreshTokens.RevogarTodosDoUsuarioAsync(usuario.Id, tempo.GetUtcNow().UtcDateTime, ct);
        }
        else
        {
            await GarantirCpfLivreAsync(tutor.Cpf, ignorarUsuarioId: null, ct);
            var novo = new Usuario
            {
                UserName = tutor.Email,
                Email = tutor.Email,
                EmailConfirmed = true,
                Nome = tutor.Nome,
                Cpf = tutor.Cpf,
                DataCriacao = tempo.GetUtcNow().UtcDateTime
            };
            Verificar(await userManager.CreateAsync(novo, request.Senha));
            Verificar(await userManager.AddToRoleAsync(novo, Perfis.Tutor));
            tutor.UsuarioId = novo.Id;
            await tutores.SaveChangesAsync(ct);
        }

        await transacao.CommitAsync(ct);
        return await ObterAsync(id, ct);
    }

    private async Task GarantirCpfLivreAsync(string cpf, int? ignorarUsuarioId, CancellationToken ct)
    {
        if (await tutores.ExisteCpfDeUsuarioAsync(cpf, ignorarUsuarioId, ct))
            throw new ConflitoException("Já existe um usuário do sistema com este CPF.");
    }

    // Converte erros do Identity em exceções de domínio (mesmo critério do FuncionarioService).
    private static void Verificar(IdentityResult resultado)
    {
        if (resultado.Succeeded) return;

        if (resultado.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail)
                                      or nameof(IdentityErrorDescriber.DuplicateUserName)))
            throw new ConflitoException("Já existe um usuário do sistema com este e-mail.");

        throw new RegraNegocioException(string.Join(" ", resultado.Errors.Select(e => e.Description)));
    }

    // LGPD: depois da anonimização, o cadastro não volta a identificar ninguém.
    private static void GarantirNaoAnonimizado(Tutor tutor)
    {
        if (tutor.DataAnonimizacao is not null)
            throw new RegraNegocioException("Os dados deste responsável foram anonimizados e não podem ser alterados.");
    }

    private static NaoEncontradoException NaoEncontrado() => new("Responsável não encontrado.");
}
