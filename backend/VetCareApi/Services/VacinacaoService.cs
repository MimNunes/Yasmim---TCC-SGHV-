using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Vacinacoes;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IVacinacaoService
{
    Task<IReadOnlyList<VacinacaoResponse>> ListarPorAnimalAsync(int animalId, CancellationToken ct = default);
    Task<IReadOnlyList<ReforcoPendenteResponse>> ListarReforcosAsync(int dias, CancellationToken ct = default);
    Task<VacinacaoResponse> RegistrarAsync(RegistrarVacinacaoRequest request, int usuarioId,
        CancellationToken ct = default);
}

public class VacinacaoService(
    IVacinacaoRepository vacinacoes,
    IAnimalRepository animais,
    IFuncionarioRepository funcionarios,
    TimeProvider tempo) : IVacinacaoService
{
    public Task<IReadOnlyList<VacinacaoResponse>> ListarPorAnimalAsync(int animalId,
        CancellationToken ct = default) =>
        vacinacoes.ListarPorAnimalAsync(animalId, ct);

    // RN21: o alerta aparece na tela; o envio ao tutor por e-mail/SMS depende do RF12 (fora do escopo).
    public Task<IReadOnlyList<ReforcoPendenteResponse>> ListarReforcosAsync(int dias, CancellationToken ct = default) =>
        vacinacoes.ListarReforcosPendentesAsync(Hoje().AddDays(dias), ct);

    // RN20: registro da dose na carteira do animal, pelo veterinário ativo (caso de uso "Registrar vacinação").
    public async Task<VacinacaoResponse> RegistrarAsync(RegistrarVacinacaoRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await funcionarios.GetIdVeterinarioAtivoPorUsuarioAsync(usuarioId, ct)
                            ?? throw new RegraNegocioException("Somente veterinários ativos podem registrar vacinas.");
        var animal = await animais.GetByIdAsync(request.AnimalId, ct)
                     ?? throw new NaoEncontradoException("Paciente não encontrado.");
        if (!animal.Ativo)
            throw new RegraNegocioException("O paciente está inativo. Reative o cadastro para registrar vacinas.");
        if (request.DataAplicacao!.Value > Hoje())
            throw new RegraNegocioException("A data de aplicação não pode estar no futuro.");
        if (request.DataAplicacao.Value < animal.DataNascimento)
            throw new RegraNegocioException("A data de aplicação é anterior ao nascimento do paciente.");

        var vacinacao = new Vacinacao
        {
            AnimalId = animal.Id,
            Imunobiologico = request.Imunobiologico.Trim(),
            DataAplicacao = request.DataAplicacao.Value,
            Lote = request.Lote.Trim().ToUpperInvariant(),
            DataReforco = request.DataReforco!.Value,
            Observacoes = EstoqueMappings.Normalizar(request.Observacoes),
            VeterinarioId = veterinarioId,
            DataRegistro = tempo.GetUtcNow().UtcDateTime
        };
        await vacinacoes.AddAsync(vacinacao, ct);
        await vacinacoes.SaveChangesAsync(ct);
        return (await vacinacoes.GetResponseAsync(vacinacao.Id, ct))!;
    }

    private DateOnly Hoje() => DateOnly.FromDateTime(Fuso.ParaBrasilia(tempo.GetUtcNow().UtcDateTime));
}
