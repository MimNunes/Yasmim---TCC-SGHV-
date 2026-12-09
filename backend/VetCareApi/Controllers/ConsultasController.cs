using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Consultas;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF03 — agenda de consultas. Por ora só funcionários; o agendamento pelo tutor virá com a área do tutor.
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class ConsultasController(IConsultaService consultaService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ConsultaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<ConsultaResponse>>> Listar([FromQuery] ListarConsultasQuery filtro,
        CancellationToken ct) =>
        Ok(await consultaService.ListarAsync(filtro, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ConsultaResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await consultaService.ObterAsync(id, ct));

    [HttpPost]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ConsultaResponse>> Agendar(SalvarConsultaRequest request, CancellationToken ct)
    {
        var consulta = await consultaService.AgendarAsync(request, User.UsuarioId(), ct);
        return CreatedAtAction(nameof(Obter), new { id = consulta.Id }, consulta);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ConsultaResponse>> Reagendar(int id, SalvarConsultaRequest request,
        CancellationToken ct) =>
        Ok(await consultaService.ReagendarAsync(id, request, ct));

    [HttpPost("{id:int}/confirmar")]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ConsultaResponse>> Confirmar(int id, CancellationToken ct) =>
        Ok(await consultaService.ConfirmarAsync(id, ct));

    [HttpPost("{id:int}/cancelar")]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ConsultaResponse>> Cancelar(int id, CancelarConsultaRequest request,
        CancellationToken ct) =>
        Ok(await consultaService.CancelarAsync(id, request, User.UsuarioId(), ct));
}
