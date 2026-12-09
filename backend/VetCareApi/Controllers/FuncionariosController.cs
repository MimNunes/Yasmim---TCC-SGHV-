using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF09. Gestão da equipe é exclusiva do administrador (inclui salário e credenciais).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Administrador)]
public class FuncionariosController(IFuncionarioService funcionarioService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PaginaResponse<FuncionarioResumoResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PaginaResponse<FuncionarioResumoResponse>>> Listar(
        [FromQuery] ListarFuncionariosQuery filtro, CancellationToken ct) =>
        Ok(await funcionarioService.ListarAsync(filtro, ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<FuncionarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<FuncionarioResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await funcionarioService.ObterAsync(id, ct));

    [HttpPost]
    [ProducesResponseType<FuncionarioResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<FuncionarioResponse>> Criar(CriarFuncionarioRequest request, CancellationToken ct)
    {
        var funcionario = await funcionarioService.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = funcionario.Id }, funcionario);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType<FuncionarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<FuncionarioResponse>> Atualizar(int id, SalvarFuncionarioRequest request,
        CancellationToken ct) =>
        Ok(await funcionarioService.AtualizarAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/inativar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Inativar(int id, CancellationToken ct)
    {
        await funcionarioService.AlterarSituacaoAsync(id, ativo: false, User.UsuarioId(), ct);
        return NoContent();
    }

    [HttpPost("{id:int}/reativar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reativar(int id, CancellationToken ct)
    {
        await funcionarioService.AlterarSituacaoAsync(id, ativo: true, User.UsuarioId(), ct);
        return NoContent();
    }

    [HttpPost("{id:int}/redefinir-senha")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RedefinirSenha(int id, RedefinirSenhaRequest request, CancellationToken ct)
    {
        await funcionarioService.RedefinirSenhaAsync(id, request, ct);
        return NoContent();
    }
}
