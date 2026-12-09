using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Receituarios;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF06 — receituário veterinário. Funcionários consultam e imprimem; emitir é do veterinário (RN07).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class ReceituariosController(IReceituarioService receituarioService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ReceituarioResumoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<ReceituarioResumoResponse>>> Listar(
        [FromQuery] ListarReceituariosQuery filtro, CancellationToken ct) =>
        Ok(await receituarioService.ListarAsync(filtro, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<ReceituarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReceituarioResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await receituarioService.ObterAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ReceituarioResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ReceituarioResponse>> Emitir(EmitirReceituarioRequest request,
        CancellationToken ct)
    {
        var receituario = await receituarioService.EmitirAsync(request, User.UsuarioId(), ct);
        return CreatedAtAction(nameof(Obter), new { id = receituario.Id }, receituario);
    }
}
