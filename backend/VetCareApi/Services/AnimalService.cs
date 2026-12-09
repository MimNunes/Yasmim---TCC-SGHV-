using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Repositories;

namespace VetCareApi.Services;

public interface IAnimalService
{
    Task<PaginaResponse<AnimalResumoResponse>> ListarAsync(ListarAnimaisQuery filtro, CancellationToken ct = default);
    Task<AnimalResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<AnimalResponse> CriarAsync(SalvarAnimalRequest request, CancellationToken ct = default);
    Task<AnimalResponse> AtualizarAsync(int id, SalvarAnimalRequest request, CancellationToken ct = default);
    Task AlterarSituacaoAsync(int id, bool ativo, CancellationToken ct = default);
}

public class AnimalService(IAnimalRepository animais, ITutorRepository tutores, TimeProvider tempo) : IAnimalService
{
    private const string MicrochipDuplicado = "Já existe um animal cadastrado com este microchip.";

    public Task<PaginaResponse<AnimalResumoResponse>> ListarAsync(ListarAnimaisQuery filtro,
        CancellationToken ct = default) => animais.ListarAsync(filtro, ct);

    public async Task<AnimalResponse> ObterAsync(int id, CancellationToken ct = default)
    {
        var animal = await animais.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        return animal.ToResponse();
    }

    public async Task<AnimalResponse> CriarAsync(SalvarAnimalRequest request, CancellationToken ct = default)
    {
        await ValidarTutorAsync(request.TutorId, ct);
        await ValidarMicrochipAsync(request.Microchip, null, ct);

        var animal = request.ToEntity(tempo.GetUtcNow().UtcDateTime);
        await animais.AddAsync(animal, ct);
        await animais.SaveChangesAsync(ct);
        return (await animais.GetByIdAsync(animal.Id, ct))!.ToResponse();
    }

    public async Task<AnimalResponse> AtualizarAsync(int id, SalvarAnimalRequest request, CancellationToken ct = default)
    {
        var animal = await animais.GetByIdAsync(id, ct) ?? throw NaoEncontrado();

        // Só valida o tutor se ele mudou: editar um animal de tutor já inativo continua permitido.
        if (request.TutorId != animal.TutorId) await ValidarTutorAsync(request.TutorId, ct);
        await ValidarMicrochipAsync(request.Microchip, id, ct);

        request.AplicarEm(animal);
        await animais.SaveChangesAsync(ct);
        return (await animais.GetByIdAsync(id, ct))!.ToResponse();
    }

    public async Task AlterarSituacaoAsync(int id, bool ativo, CancellationToken ct = default)
    {
        var animal = await animais.GetByIdAsync(id, ct) ?? throw NaoEncontrado();

        if (ativo && !animal.Tutor.Ativo)
            throw new RegraNegocioException("Reative o responsável antes de reativar o animal.");

        animal.Ativo = ativo;
        await animais.SaveChangesAsync(ct);
    }

    // RN01: o vínculo exige um tutor existente e ativo.
    private async Task ValidarTutorAsync(int tutorId, CancellationToken ct)
    {
        var tutor = await tutores.GetByIdAsync(tutorId, ct)
                    ?? throw new RegraNegocioException("O responsável informado não existe.");
        if (!tutor.Ativo)
            throw new RegraNegocioException("O responsável informado está inativo.");
    }

    private async Task ValidarMicrochipAsync(string? microchip, int? ignorarId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(microchip)) return;
        if (await animais.ExisteMicrochipAsync(microchip.Trim().ToUpperInvariant(), ignorarId, ct))
            throw new ConflitoException(MicrochipDuplicado);
    }

    private static NaoEncontradoException NaoEncontrado() => new("Animal não encontrado.");
}
