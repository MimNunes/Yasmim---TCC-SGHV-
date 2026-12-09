using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;

namespace VetCareApi.Utils;

public static class ClaimsExtensions
{
    // Id do Usuario autenticado (claim "sub"). Só chame em endpoints com [Authorize].
    public static int UsuarioId(this ClaimsPrincipal usuario) =>
        int.Parse(usuario.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
}
