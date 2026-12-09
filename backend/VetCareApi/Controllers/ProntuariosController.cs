using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Prontuarios;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF04 — prontuário eletrônico. Todos os funcionários consultam o histórico clínico (diagrama de casos de uso);
// registrar, editar, encerrar e aditar é exclusivo do veterinário (RN07). Roles da classe e do método se somam.
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class ProntuariosController(IProntuarioService prontuarioService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ProntuarioResumoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<ProntuarioResumoResponse>>> Listar(
        [FromQuery] ListarProntuariosQuery filtro, CancellationToken ct) =>
        Ok(await prontuarioService.ListarPorAnimalAsync(filtro.AnimalId, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<ProntuarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProntuarioResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await prontuarioService.ObterAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ProntuarioResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ProntuarioResponse>> Abrir(AbrirProntuarioRequest request, CancellationToken ct)
    {
        var prontuario = await prontuarioService.AbrirAsync(request, User.UsuarioId(), ct);
        return CreatedAtAction(nameof(Obter), new { id = prontuario.Id }, prontuario);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ProntuarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ProntuarioResponse>> Salvar(int id, SalvarProntuarioRequest request,
        CancellationToken ct) =>
        Ok(await prontuarioService.SalvarAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/encerrar")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ProntuarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ProntuarioResponse>> Encerrar(int id, EncerrarProntuarioRequest request,
        CancellationToken ct) =>
        Ok(await prontuarioService.EncerrarAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/aditamentos")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ProntuarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ProntuarioResponse>> Aditar(int id, AditamentoRequest request,
        CancellationToken ct) =>
        Ok(await prontuarioService.AditarAsync(id, request, User.UsuarioId(), ct));
}
