using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.Models;
using VetCareApi.Services;

namespace VetCareApi.Controllers;

// Separado de FuncionariosController: lá a classe exige Administrador, e [Authorize] de classe e de
// método se somam (AND). Aqui qualquer funcionário escolhe o veterinário (ex.: agenda), sem dados pessoais.
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class VeterinariosController(IFuncionarioService funcionarioService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<VeterinarioResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<VeterinarioResponse>>> Listar(CancellationToken ct) =>
        Ok(await funcionarioService.ListarVeterinariosAsync(ct));
}
