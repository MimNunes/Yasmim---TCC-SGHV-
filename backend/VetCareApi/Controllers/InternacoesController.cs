using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Internacoes;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF05 — internações. Funcionários consultam; internar, mudar o status e dar alta é do veterinário
// (caso de uso "Gerenciar internação", critério da RN07).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class InternacoesController(IInternacaoService internacaoService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<InternacaoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<InternacaoResponse>>> Listar(
        [FromQuery] ListarInternacoesQuery filtro, CancellationToken ct) =>
        Ok(await internacaoService.ListarAsync(filtro, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<InternacaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<InternacaoResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await internacaoService.ObterAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<InternacaoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<InternacaoResponse>> Internar(InternarRequest request, CancellationToken ct)
    {
        var internacao = await internacaoService.InternarAsync(request, User.UsuarioId(), ct);
        return CreatedAtAction(nameof(Obter), new { id = internacao.Id }, internacao);
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<InternacaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<InternacaoResponse>> AlterarStatus(int id, AlterarStatusInternacaoRequest request,
        CancellationToken ct) =>
        Ok(await internacaoService.AlterarStatusAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/alta")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<InternacaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<InternacaoResponse>> DarAlta(int id, AltaRequest request, CancellationToken ct) =>
        Ok(await internacaoService.DarAltaAsync(id, request, User.UsuarioId(), ct));
}

// Leitos: consulta por funcionários; cadastro e inativação pelo administrador.
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class LeitosController(IInternacaoService internacaoService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<LeitoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<LeitoResponse>>> Listar([FromQuery] bool incluirInativos,
        CancellationToken ct) =>
        Ok(await internacaoService.ListarLeitosAsync(incluirInativos, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.Administrador)]
    [ProducesResponseType<LeitoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<LeitoResponse>> Criar(SalvarLeitoRequest request, CancellationToken ct)
    {
        var leito = await internacaoService.CriarLeitoAsync(request, ct);
        return Created("/Leitos", leito);
    }

    [HttpPost("{id:int}/inativar")]
    [Authorize(Roles = Perfis.Administrador)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Inativar(int id, CancellationToken ct)
    {
        await internacaoService.AlterarSituacaoLeitoAsync(id, ativo: false, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/reativar")]
    [Authorize(Roles = Perfis.Administrador)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Reativar(int id, CancellationToken ct)
    {
        await internacaoService.AlterarSituacaoLeitoAsync(id, ativo: true, ct);
        return NoContent();
    }
}
