namespace VetCareApi.DTOs.Auth;

public record LoginRequest(string Email, string Senha);

public record RefreshRequest(string RefreshToken);

public record UsuarioResponse(int Id, string Nome, string Email, IReadOnlyList<string> Perfis);

public record AuthResponse(
    string AccessToken,
    DateTime AccessTokenExpiraEm,
    string RefreshToken,
    DateTime RefreshTokenExpiraEm,
    UsuarioResponse Usuario);
