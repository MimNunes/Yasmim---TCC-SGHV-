using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Painel;
using VetCareApi.Models;
using VetCareApi.Services;

namespace VetCareApi.Controllers;

// Dados da tela inicial dos funcionários (protótipo "tela inicial").
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class PainelController(IPainelService painelService) : ControllerBase
{
    [HttpGet("indicadores")]
    [ProducesResponseType<IndicadoresResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IndicadoresResponse>> Indicadores(CancellationToken ct) =>
        Ok(await painelService.ObterIndicadoresAsync(ct));
}
