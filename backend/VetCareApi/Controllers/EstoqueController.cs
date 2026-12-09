using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Estoque;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF07 — estoque de medicamentos e insumos ("SuperVet" no protótipo da tela inicial).
// Todos os funcionários consultam e registram saídas (uso no atendimento); cadastrar itens e registrar
// entradas é do administrador e do atendente (RN18). Roles da classe e do método se somam.
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class EstoqueController(IEstoqueService estoqueService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PaginaResponse<ItemEstoqueResumoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PaginaResponse<ItemEstoqueResumoResponse>>> Listar(
        [FromQuery] ListarItensEstoqueQuery filtro, CancellationToken ct) =>
        Ok(await estoqueService.ListarAsync(filtro, ct));

    [HttpGet("indicadores")]
    [ProducesResponseType<IndicadoresEstoqueResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IndicadoresEstoqueResponse>> Indicadores(CancellationToken ct) =>
        Ok(await estoqueService.ObterIndicadoresAsync(ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<ItemEstoqueResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ItemEstoqueResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await estoqueService.ObterAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.GestaoEstoque)]
    [ProducesResponseType<ItemEstoqueResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ItemEstoqueResponse>> Criar(SalvarItemEstoqueRequest request,
        CancellationToken ct)
    {
        var item = await estoqueService.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = item.Id }, item);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Perfis.GestaoEstoque)]
    [ProducesResponseType<ItemEstoqueResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ItemEstoqueResponse>> Atualizar(int id, SalvarItemEstoqueRequest request,
        CancellationToken ct) =>
        Ok(await estoqueService.AtualizarAsync(id, request, ct));

    [HttpPost("{id:int}/inativar")]
    [Authorize(Roles = Perfis.GestaoEstoque)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Inativar(int id, CancellationToken ct)
    {
        await estoqueService.AlterarSituacaoAsync(id, ativo: false, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/reativar")]
    [Authorize(Roles = Perfis.GestaoEstoque)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reativar(int id, CancellationToken ct)
    {
        await estoqueService.AlterarSituacaoAsync(id, ativo: true, ct);
        return NoContent();
    }

    [HttpGet("{id:int}/movimentacoes")]
    [ProducesResponseType<PaginaResponse<MovimentacaoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PaginaResponse<MovimentacaoResponse>>> Movimentacoes(int id,
        [FromQuery] ListarMovimentacoesQuery query, CancellationToken ct) =>
        Ok(await estoqueService.ListarMovimentacoesAsync(id, query, ct));

    [HttpPost("{id:int}/entradas")]
    [Authorize(Roles = Perfis.GestaoEstoque)]
    [ProducesResponseType<ItemEstoqueResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ItemEstoqueResponse>> RegistrarEntrada(int id, EntradaEstoqueRequest request,
        CancellationToken ct) =>
        Ok(await estoqueService.RegistrarEntradaAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/saidas")]
    [ProducesResponseType<ItemEstoqueResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ItemEstoqueResponse>> RegistrarSaida(int id, SaidaEstoqueRequest request,
        CancellationToken ct) =>
        Ok(await estoqueService.RegistrarSaidaAsync(id, request, User.UsuarioId(), ct));
}
