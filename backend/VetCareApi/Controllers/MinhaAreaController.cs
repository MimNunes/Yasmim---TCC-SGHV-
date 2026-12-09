using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.AreaTutor;
using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.DadosPessoais;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.DTOs.Tutores;
using VetCareApi.DTOs.Vacinacoes;
using VetCareApi.Models;
using VetCareApi.Services;
using VetCareApi.Utils;

namespace VetCareApi.Controllers;

// Área do tutor. Só o perfil Tutor; o responsável é sempre o do token (nenhuma rota recebe o id do tutor).
[ApiController]
[Route("[controller]")]
[Authorize(Roles = Perfis.Tutor)]
public class MinhaAreaController(IAreaTutorService areaTutor, IDadosPessoaisService dadosPessoais) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<TutorResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<TutorResponse>> Cadastro(CancellationToken ct) =>
        Ok(await areaTutor.ObterCadastroAsync(User.UsuarioId(), ct));

    // LGPD, art. 18, II e V: o tutor baixa a cópia dos próprios dados.
    [HttpGet("dados")]
    [ProducesResponseType<DadosTitularResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<DadosTitularResponse>> MeusDados(CancellationToken ct) =>
        Ok(await dadosPessoais.ExportarAsync(await areaTutor.ObterTutorIdAsync(User.UsuarioId(), ct), ct));

    [HttpGet("animais/{id:int}")]
    [ProducesResponseType<AnimalResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AnimalResponse>> Animal(int id, CancellationToken ct) =>
        Ok(await areaTutor.ObterAnimalAsync(User.UsuarioId(), id, ct));

    [HttpGet("animais/{id:int}/vacinas")]
    [ProducesResponseType<IReadOnlyList<VacinacaoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<VacinacaoResponse>>> Vacinas(int id, CancellationToken ct) =>
        Ok(await areaTutor.ListarVacinasAsync(User.UsuarioId(), id, ct));

    [HttpGet("animais/{id:int}/historico")]
    [ProducesResponseType<IReadOnlyList<AtendimentoTutorResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<AtendimentoTutorResponse>>> Historico(int id,
        CancellationToken ct) =>
        Ok(await areaTutor.ListarHistoricoAsync(User.UsuarioId(), id, ct));

    [HttpGet("consultas")]
    [ProducesResponseType<IReadOnlyList<ConsultaResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ConsultaResponse>>> Consultas(CancellationToken ct) =>
        Ok(await areaTutor.ListarConsultasAsync(User.UsuarioId(), ct));

    [HttpGet("veterinarios")]
    [ProducesResponseType<IReadOnlyList<VeterinarioResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<VeterinarioResponse>>> Veterinarios(CancellationToken ct) =>
        Ok(await areaTutor.ListarVeterinariosAsync(ct));

    // RN04: mesmas regras da agenda (horário livre do veterinário, transação serializável).
    [HttpPost("consultas")]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ConsultaResponse>> Agendar(SalvarConsultaRequest request, CancellationToken ct) =>
        Ok(await areaTutor.AgendarAsync(User.UsuarioId(), request, ct));

    // RN05 (2 h de antecedência) e RN06 (motivo, data e quem cancelou).
    [HttpPost("consultas/{id:int}/cancelar")]
    [ProducesResponseType<ConsultaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ConsultaResponse>> Cancelar(int id, CancelarConsultaRequest request,
        CancellationToken ct) =>
        Ok(await areaTutor.CancelarAsync(User.UsuarioId(), id, request, ct));
}
