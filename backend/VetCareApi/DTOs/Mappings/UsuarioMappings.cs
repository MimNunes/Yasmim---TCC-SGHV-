using VetCareApi.DTOs.Auth;
using VetCareApi.Models;

namespace VetCareApi.DTOs.Mappings;

public static class UsuarioMappings
{
    public static UsuarioResponse ToResponse(this Usuario usuario, IEnumerable<string> perfis) =>
        new(usuario.Id, usuario.Nome, usuario.Email ?? string.Empty, [.. perfis]);
}
