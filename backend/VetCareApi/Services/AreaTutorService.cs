using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.AreaTutor;
using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.DTOs.Tutores;
using VetCareApi.DTOs.Vacinacoes;
using VetCareApi.Exceptions;
using VetCareApi.Repositories;

namespace VetCareApi.Services;

// Área do tutor (diagrama de casos de uso; objetivo específico 3): o tutor vê só os próprios animais, consultas,
// histórico e vacinas, e agenda ou cancela consultas deles. O tutor vem sempre do login do token; um animal ou uma
// consulta de outro tutor responde 404, como se não existisse. As regras do agendamento (RN04) e do cancelamento
// (RN05, RN06) são as mesmas da agenda: este serviço confere a posse e delega ao ConsultaService.
public interface IAreaTutorService
{
    Task<int> ObterTutorIdAsync(int usuarioId, CancellationToken ct = default);
    Task<TutorResponse> ObterCadastroAsync(int usuarioId, CancellationToken ct = default);
    Task<AnimalResponse> ObterAnimalAsync(int usuarioId, int animalId, CancellationToken ct = default);
    Task<IReadOnlyList<VacinacaoResponse>> ListarVacinasAsync(int usuarioId, int animalId,
        CancellationToken ct = default);
    Task<IReadOnlyList<AtendimentoTutorResponse>> ListarHistoricoAsync(int usuarioId, int animalId,
        CancellationToken ct = default);
    Task<IReadOnlyList<ConsultaResponse>> ListarConsultasAsync(int usuarioId, CancellationToken ct = default);
    Task<IReadOnlyList<VeterinarioResponse>> ListarVeterinariosAsync(CancellationToken ct = default);
    Task<ConsultaResponse> AgendarAsync(int usuarioId, SalvarConsultaRequest request, CancellationToken ct = default);
    Task<ConsultaResponse> CancelarAsync(int usuarioId, int consultaId, CancelarConsultaRequest request,
        CancellationToken ct = default);
}

public class AreaTutorService(
    ITutorRepository tutores,
    IAreaTutorRepository areaTutor,
    ITutorService tutorService,
    IAnimalService animalService,
    IVacinacaoService vacinacaoService,
    IConsultaService consultaService,
    IFuncionarioService funcionarioService) : IAreaTutorService
{
    public Task<int> ObterTutorIdAsync(int usuarioId, CancellationToken ct = default) => TutorIdAsync(usuarioId, ct);

    public async Task<TutorResponse> ObterCadastroAsync(int usuarioId, CancellationToken ct = default)
    {
        var cadastro = await tutorService.ObterAsync(await TutorIdAsync(usuarioId, ct), ct);
        // Só os animais ativos aparecem para o tutor.
        return cadastro with { Animais = [.. cadastro.Animais.Where(a => a.Ativo)] };
    }

    public async Task<AnimalResponse> ObterAnimalAsync(int usuarioId, int animalId, CancellationToken ct = default)
    {
        await GarantirAnimalAsync(usuarioId, animalId, ct);
        return await animalService.ObterAsync(animalId, ct);
    }

    public async Task<IReadOnlyList<VacinacaoResponse>> ListarVacinasAsync(int usuarioId, int animalId,
        CancellationToken ct = default)
    {
        await GarantirAnimalAsync(usuarioId, animalId, ct);
        return await vacinacaoService.ListarPorAnimalAsync(animalId, ct);
    }

    public async Task<IReadOnlyList<AtendimentoTutorResponse>> ListarHistoricoAsync(int usuarioId, int animalId,
        CancellationToken ct = default)
    {
        await GarantirAnimalAsync(usuarioId, animalId, ct);
        return await areaTutor.ListarAtendimentosAsync(animalId, ct);
    }

    public async Task<IReadOnlyList<ConsultaResponse>> ListarConsultasAsync(int usuarioId,
        CancellationToken ct = default) =>
        await areaTutor.ListarConsultasAsync(await TutorIdAsync(usuarioId, ct), ct);

    public Task<IReadOnlyList<VeterinarioResponse>> ListarVeterinariosAsync(CancellationToken ct = default) =>
        funcionarioService.ListarVeterinariosAsync(ct);

    public async Task<ConsultaResponse> AgendarAsync(int usuarioId, SalvarConsultaRequest request,
        CancellationToken ct = default)
    {
        await GarantirAnimalAsync(usuarioId, request.AnimalId, ct);
        return await consultaService.AgendarAsync(request, usuarioId, ct);
    }

    public async Task<ConsultaResponse> CancelarAsync(int usuarioId, int consultaId, CancelarConsultaRequest request,
        CancellationToken ct = default)
    {
        var tutorId = await TutorIdAsync(usuarioId, ct);
        if (!await areaTutor.ConsultaPertenceAoTutorAsync(consultaId, tutorId, ct))
            throw new NaoEncontradoException("Consulta não encontrada.");
        return await consultaService.CancelarAsync(consultaId, request, usuarioId, ct);
    }

    private async Task<int> TutorIdAsync(int usuarioId, CancellationToken ct) =>
        await tutores.GetIdPorUsuarioAsync(usuarioId, ct)
        ?? throw new NaoEncontradoException("Cadastro de responsável não encontrado para este acesso.");

    private async Task GarantirAnimalAsync(int usuarioId, int animalId, CancellationToken ct)
    {
        if (!await areaTutor.AnimalPertenceAoTutorAsync(animalId, await TutorIdAsync(usuarioId, ct), ct))
            throw new NaoEncontradoException("Paciente não encontrado.");
    }
}
