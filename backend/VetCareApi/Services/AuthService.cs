using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using VetCareApi.DTOs.Auth;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;
using VetCareApi.Settings;

namespace VetCareApi.Services;

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<AuthResponse> RenovarAsync(RefreshRequest request, CancellationToken ct = default);
    Task LogoutAsync(int usuarioId, RefreshRequest request, CancellationToken ct = default);
    Task<UsuarioResponse> ObterUsuarioAsync(int usuarioId);
}

public class AuthService(
    UserManager<Usuario> userManager,
    SignInManager<Usuario> signInManager,
    IJwtTokenService jwtTokenService,
    IRefreshTokenRepository refreshTokens,
    IOptions<JwtSettings> jwtOptions,
    TimeProvider tempo) : IAuthService
{
    // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails estão cadastrados.
    private const string CredenciaisInvalidas = "E-mail ou senha inválidos.";
    private const string RefreshInvalido = "Sessão expirada. Faça login novamente.";

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var usuario = await userManager.FindByEmailAsync(request.Email)
                      ?? throw new NaoAutorizadoException(CredenciaisInvalidas);

        var resultado = await signInManager.CheckPasswordSignInAsync(usuario, request.Senha, lockoutOnFailure: true);
        if (resultado.IsLockedOut)
            throw new NaoAutorizadoException("Acesso bloqueado temporariamente por excesso de tentativas.");
        if (!resultado.Succeeded)
            throw new NaoAutorizadoException(CredenciaisInvalidas);

        // RN19: checado após a senha, para só informar a inativação a quem conhece a credencial.
        if (!usuario.Ativo)
            throw new NaoAutorizadoException("Usuário inativo. Procure o administrador do sistema.");

        return await EmitirTokensAsync(usuario, ct);
    }

    public async Task<AuthResponse> RenovarAsync(RefreshRequest request, CancellationToken ct = default)
    {
        var agora = tempo.GetUtcNow().UtcDateTime;
        var token = await refreshTokens.GetByHashAsync(Hash(request.RefreshToken), ct)
                    ?? throw new NaoAutorizadoException(RefreshInvalido);

        // Token já revogado sendo reutilizado indica possível roubo: encerra todas as sessões do usuário.
        if (token.DataRevogacao is not null)
        {
            await refreshTokens.RevogarTodosDoUsuarioAsync(token.UsuarioId, agora, ct);
            throw new NaoAutorizadoException(RefreshInvalido);
        }

        if (token.DataExpiracao <= agora || !token.Usuario.Ativo) // RN19
            throw new NaoAutorizadoException(RefreshInvalido);

        // Rotação: cada refresh token vale uma única vez.
        token.DataRevogacao = agora;
        return await EmitirTokensAsync(token.Usuario, ct);
    }

    public async Task LogoutAsync(int usuarioId, RefreshRequest request, CancellationToken ct = default)
    {
        var token = await refreshTokens.GetByHashAsync(Hash(request.RefreshToken), ct);

        // Logout é idempotente: token inexistente, alheio ou já revogado não gera erro.
        if (token is null || token.UsuarioId != usuarioId || token.DataRevogacao is not null) return;

        token.DataRevogacao = tempo.GetUtcNow().UtcDateTime;
        await refreshTokens.SaveChangesAsync(ct);
    }

    public async Task<UsuarioResponse> ObterUsuarioAsync(int usuarioId)
    {
        var usuario = await userManager.FindByIdAsync(usuarioId.ToString())
                      ?? throw new NaoEncontradoException("Usuário não encontrado.");
        return usuario.ToResponse(await userManager.GetRolesAsync(usuario));
    }

    private async Task<AuthResponse> EmitirTokensAsync(Usuario usuario, CancellationToken ct)
    {
        var perfis = await userManager.GetRolesAsync(usuario);
        var (accessToken, accessExpiraEm) = jwtTokenService.GerarAccessToken(usuario, perfis);

        var agora = tempo.GetUtcNow().UtcDateTime;
        var refreshToken = Base64UrlEncode(RandomNumberGenerator.GetBytes(64));
        var refreshExpiraEm = agora.AddDays(jwtOptions.Value.RefreshExpirationDays);

        await refreshTokens.AddAsync(new RefreshToken
        {
            UsuarioId = usuario.Id,
            TokenHash = Hash(refreshToken),
            DataCriacao = agora,
            DataExpiracao = refreshExpiraEm
        }, ct);
        await refreshTokens.SaveChangesAsync(ct);

        return new AuthResponse(accessToken, accessExpiraEm, refreshToken, refreshExpiraEm,
            usuario.ToResponse(perfis));
    }

    private static string Hash(string valor) =>
        Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(valor)));

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
