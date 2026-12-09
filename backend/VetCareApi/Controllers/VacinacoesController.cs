using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Vacinacoes;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF13 — carteira de vacinação (RN20) e reforços a vencer (RN21). Funcionários consultam;
// registrar a dose é do veterinário (caso de uso "Registrar vacinação", critério da RN07).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class VacinacoesController(IVacinacaoService vacinacaoService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<VacinacaoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<VacinacaoResponse>>> Listar(
        [FromQuery] ListarVacinacoesQuery filtro, CancellationToken ct) =>
        Ok(await vacinacaoService.ListarPorAnimalAsync(filtro.AnimalId, ct));

    [HttpGet("reforcos")]
    [ProducesResponseType<IReadOnlyList<ReforcoPendenteResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ReforcoPendenteResponse>>> Reforcos(
        [FromQuery] ListarReforcosQuery filtro, CancellationToken ct) =>
        Ok(await vacinacaoService.ListarReforcosAsync(filtro.Dias, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<VacinacaoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<VacinacaoResponse>> Registrar(RegistrarVacinacaoRequest request,
        CancellationToken ct)
    {
        var vacinacao = await vacinacaoService.RegistrarAsync(request, User.UsuarioId(), ct);
        return Created($"/Vacinacoes?animalId={vacinacao.AnimalId}", vacinacao);
    }
}
