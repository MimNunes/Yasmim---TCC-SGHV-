using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using VetCareApi.Models;
using VetCareApi.Settings;

namespace VetCareApi.Services;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiraEm) GerarAccessToken(Usuario usuario, IEnumerable<string> perfis);
}

public class JwtTokenService(IOptions<JwtSettings> options, TimeProvider tempo) : IJwtTokenService
{
    private readonly JwtSettings _settings = options.Value;

    public (string Token, DateTime ExpiraEm) GerarAccessToken(Usuario usuario, IEnumerable<string> perfis)
    {
        var expiraEm = tempo.GetUtcNow().UtcDateTime.AddMinutes(_settings.ExpirationMinutes);

        // Claims com nomes curtos (MapInboundClaims = false no Program.cs): o front-end lê "role" e "name" diretamente.
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, usuario.Email ?? string.Empty),
            new(JwtRegisteredClaimNames.Name, usuario.Nome),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };
        claims.AddRange(perfis.Select(p => new Claim("role", p)));

        var descritor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = expiraEm,
            Issuer = _settings.Issuer,
            Audience = _settings.Audience,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_settings.SecretKey)),
                SecurityAlgorithms.HmacSha256)
        };

        return (new JsonWebTokenHandler().CreateToken(descritor), expiraEm);
    }
}
