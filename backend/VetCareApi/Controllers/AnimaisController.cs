using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.Comum;
using VetCareApi.Models;
using VetCareApi.Services;

namespace VetCareApi.Controllers;

// RF01. Por ora só funcionários; o cadastro pelo próprio tutor virá com a área do tutor.
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class AnimaisController(IAnimalService animalService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PaginaResponse<AnimalResumoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PaginaResponse<AnimalResumoResponse>>> Listar(
        [FromQuery] ListarAnimaisQuery filtro, CancellationToken ct) =>
        Ok(await animalService.ListarAsync(filtro, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<AnimalResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AnimalResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await animalService.ObterAsync(id, ct));

    [HttpPost]
    [ProducesResponseType<AnimalResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AnimalResponse>> Criar(SalvarAnimalRequest request, CancellationToken ct)
    {
        var animal = await animalService.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = animal.Id }, animal);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<AnimalResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AnimalResponse>> Atualizar(int id, SalvarAnimalRequest request, CancellationToken ct) =>
        Ok(await animalService.AtualizarAsync(id, request, ct));

    [HttpPost("{id:int}/inativar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Inativar(int id, CancellationToken ct)
    {
        await animalService.AlterarSituacaoAsync(id, ativo: false, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/reativar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Reativar(int id, CancellationToken ct)
    {
        await animalService.AlterarSituacaoAsync(id, ativo: true, ct);
        return NoContent();
    }
}
