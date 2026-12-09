using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.DadosPessoais;
using VetCareApi.DTOs.Tutores;
using VetCareApi.Models;
using VetCareApi.Services;

namespace VetCareApi.Controllers;

// RF02. Só funcionários: na versão implementada não há autocadastro do tutor (a área do tutor é aberta pelo atendente).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class TutoresController(ITutorService tutorService, IDadosPessoaisService dadosPessoais) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PaginaResponse<TutorResumoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PaginaResponse<TutorResumoResponse>>> Listar(
        [FromQuery] ListarTutoresQuery filtro, CancellationToken ct) =>
        Ok(await tutorService.ListarAsync(filtro, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<TutorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TutorResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await tutorService.ObterAsync(id, ct));

    [HttpPost]
    [ProducesResponseType<TutorResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TutorResponse>> Criar(SalvarTutorRequest request, CancellationToken ct)
    {
        var tutor = await tutorService.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = tutor.Id }, tutor);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<TutorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TutorResponse>> Atualizar(int id, SalvarTutorRequest request, CancellationToken ct) =>
        Ok(await tutorService.AtualizarAsync(id, request, ct));

    // Área do tutor: cria o login do responsável ou redefine a senha dele.
    [HttpPut("{id:int}/acesso")]
    [Authorize(Roles = Perfis.AcessoTutor)]
    [ProducesResponseType<TutorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<TutorResponse>> DefinirAcesso(int id, DefinirAcessoTutorRequest request,
        CancellationToken ct) =>
        Ok(await tutorService.DefinirAcessoAsync(id, request, ct));

    // LGPD, art. 18, II e V: cópia dos dados do titular, quando o pedido chega à clínica.
    [HttpGet("{id:int}/dados")]
    [Authorize(Roles = Perfis.DadosPessoais)]
    [ProducesResponseType<DadosTitularResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<DadosTitularResponse>> ExportarDados(int id, CancellationToken ct) =>
        Ok(await dadosPessoais.ExportarAsync(id, ct));

    // LGPD, art. 18, VI: eliminação por anonimização (o histórico clínico e financeiro é conservado — art. 16, I).
    [HttpPost("{id:int}/anonimizar")]
    [Authorize(Roles = Perfis.DadosPessoais)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Anonimizar(int id, CancellationToken ct)
    {
        await dadosPessoais.AnonimizarAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/inativar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Inativar(int id, CancellationToken ct)
    {
        await tutorService.AlterarSituacaoAsync(id, ativo: false, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/reativar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reativar(int id, CancellationToken ct)
    {
        await tutorService.AlterarSituacaoAsync(id, ativo: true, ct);
        return NoContent();
    }
}
