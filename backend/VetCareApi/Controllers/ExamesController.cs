using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Exames;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// RF15 — exames laboratoriais e de imagem. Funcionários consultam e registram o resultado recebido do
// laboratório; solicitar, cancelar e interpretar é do veterinário (como no prontuário, RN07).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Funcionarios)]
public class ExamesController(IExameService exameService) : ControllerBase
{
    // Margem sobre o limite do arquivo (10 MB) para os cabeçalhos do multipart.
    private const long LimiteRequisicaoUpload = 11 * 1024 * 1024;

    [HttpGet]
    [ProducesResponseType<PaginaResponse<ExameResumoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PaginaResponse<ExameResumoResponse>>> Listar(
        [FromQuery] ListarExamesQuery filtro, CancellationToken ct) =>
        Ok(await exameService.ListarAsync(filtro, ct));

    [HttpGet("indicadores")]
    [ProducesResponseType<IndicadoresExamesResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IndicadoresExamesResponse>> Indicadores(CancellationToken ct) =>
        Ok(await exameService.ObterIndicadoresAsync(ct));

    [HttpGet("{id:int}")]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ExameResponse>> Obter(int id, CancellationToken ct) =>
        Ok(await exameService.ObterAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExameResponse>> Solicitar(SolicitarExameRequest request, CancellationToken ct)
    {
        var exame = await exameService.SolicitarAsync(request, User.UsuarioId(), ct);
        return CreatedAtAction(nameof(Obter), new { id = exame.Id }, exame);
    }

    [HttpPut("{id:int}/resultado")]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExameResponse>> RegistrarResultado(int id, RegistrarResultadoRequest request,
        CancellationToken ct) =>
        Ok(await exameService.RegistrarResultadoAsync(id, request, User.UsuarioId(), ct));

    [HttpPut("{id:int}/interpretacao")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExameResponse>> Interpretar(int id, InterpretacaoExameRequest request,
        CancellationToken ct) =>
        Ok(await exameService.InterpretarAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/cancelar")]
    [Authorize(Roles = Perfis.Veterinario)]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExameResponse>> Cancelar(int id, CancelarExameRequest request,
        CancellationToken ct) =>
        Ok(await exameService.CancelarAsync(id, request, User.UsuarioId(), ct));

    [HttpPost("{id:int}/arquivos")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(LimiteRequisicaoUpload)]
    [RequestFormLimits(MultipartBodyLengthLimit = LimiteRequisicaoUpload)]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExameResponse>> AnexarArquivo(int id, IFormFile arquivo, CancellationToken ct)
    {
        await using var conteudo = arquivo.OpenReadStream();
        return Ok(await exameService.AnexarArquivoAsync(id, conteudo, arquivo.FileName, arquivo.Length,
            User.UsuarioId(), ct));
    }

    [HttpGet("{id:int}/arquivos/{arquivoId:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> BaixarArquivo(int id, int arquivoId, CancellationToken ct)
    {
        var arquivo = await exameService.AbrirArquivoAsync(id, arquivoId, ct);
        return File(arquivo.Conteudo, arquivo.TipoConteudo, arquivo.NomeOriginal);
    }

    [HttpDelete("{id:int}/arquivos/{arquivoId:int}")]
    [ProducesResponseType<ExameResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExameResponse>> RemoverArquivo(int id, int arquivoId, CancellationToken ct) =>
        Ok(await exameService.RemoverArquivoAsync(id, arquivoId, ct));
}
