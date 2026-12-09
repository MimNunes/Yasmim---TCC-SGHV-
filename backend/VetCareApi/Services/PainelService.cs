using VetCareApi.DTOs.Painel;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IPainelService
{
    Task<IndicadoresResponse> ObterIndicadoresAsync(CancellationToken ct = default);
}

public class PainelService(
    IConsultaRepository consultas,
    IAnimalRepository animais,
    ITutorRepository tutores,
    IInternacaoRepository internacoes,
    TimeProvider tempo) : IPainelService
{
    // Sequencial de propósito: as consultas compartilham o mesmo DbContext, que não aceita uso concorrente.
    public async Task<IndicadoresResponse> ObterIndicadoresAsync(CancellationToken ct = default)
    {
        // "Hoje" no horário de Brasília, não no UTC do banco.
        var (inicio, fim) = Fuso.DiaEmUtc(tempo.GetUtcNow().UtcDateTime);
        return new IndicadoresResponse(
            await consultas.ContarNoPeriodoAsync(inicio, fim, ct),
            await animais.ContarAtivosAsync(ct),
            await tutores.ContarAtivosAsync(ct),
            await internacoes.ContarAtivasAsync(ct));
    }
}
