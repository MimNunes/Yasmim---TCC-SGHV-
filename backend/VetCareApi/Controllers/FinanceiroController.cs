using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Financeiro;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF08 — financeiro. Administrador e atendente (RN18: o módulo Financeiro dos dois perfis); desconto e
// tabela de preços só para o administrador (RN17). A cobrança do atendimento nasce no encerramento (RN15).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.GestaoFinanceira)]
public class FinanceiroController(IFinanceiroService financeiroService) : ControllerBase
{
    [HttpGet("precos")]
    [ProducesResponseType<IReadOnlyList<PrecoAtendimentoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<PrecoAtendimentoResponse>>> Precos(CancellationToken ct) =>
        Ok(await financeiroService.ListarPrecosAsync(ct));

    [HttpPut("precos/{tipo}")]
    [Authorize(Roles = Perfis.Administrador)]
    [ProducesResponseType<PrecoAtendimentoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PrecoAtendimentoResponse>> SalvarPreco(TipoConsulta tipo,
        SalvarPrecoRequest request, CancellationToken ct) =>
        Ok(await financeiroService.SalvarPrecoAsync(tipo, request, ct));

    [HttpGet("indicadores")]
    [ProducesResponseType<IndicadoresFinanceiroResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IndicadoresFinanceiroResponse>> Indicadores(CancellationToken ct) =>
        Ok(await financeiroService.ObterIndicadoresAsync(ct));

    [HttpGet("cobrancas")]
    [ProducesResponseType<PaginaResponse<CobrancaResumoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PaginaResponse<CobrancaResumoResponse>>> Listar(
        [FromQuery] ListarCobrancasQuery filtro, CancellationToken ct) =>
        Ok(await financeiroService.ListarAsync(filtro, ct));

    [HttpGet("cobrancas/{id:int}")]
    [ProducesResponseType<CobrancaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CobrancaResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await financeiroService.ObterAsync(id, ct));

    [HttpPost("cobrancas")]
    [ProducesResponseType<CobrancaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<CobrancaResponse>> CriarAvulsa(CriarCobrancaRequest request, CancellationToken ct)
    {
        var cobranca = await financeiroService.CriarAvulsaAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = cobranca.Id }, cobranca);
    }

    [HttpPost("cobrancas/{id:int}/itens")]
    [ProducesResponseType<CobrancaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CobrancaResponse>> AdicionarItem(int id, ItemCobrancaRequest request,
        CancellationToken ct) =>
        Ok(await financeiroService.AdicionarItemAsync(id, request, ct));

    [HttpPost("cobrancas/{id:int}/pagamentos")]
    [ProducesResponseType<CobrancaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<CobrancaResponse>> RegistrarPagamento(int id, PagamentoRequest request,
        CancellationToken ct) =>
        Ok(await financeiroService.RegistrarPagamentoAsync(id, request, User.UsuarioId(), ct));

    [HttpPut("cobrancas/{id:int}/desconto")]
    [Authorize(Roles = Perfis.Administrador)]
    [ProducesResponseType<CobrancaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<CobrancaResponse>> ConcederDesconto(int id, DescontoRequest request,
        CancellationToken ct) =>
        Ok(await financeiroService.ConcederDescontoAsync(id, request, User.UsuarioId(), ct));
}
