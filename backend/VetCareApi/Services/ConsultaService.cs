using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IConsultaService
{
    Task<IReadOnlyList<ConsultaResponse>> ListarAsync(ListarConsultasQuery filtro, CancellationToken ct = default);
    Task<ConsultaResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<ConsultaResponse> AgendarAsync(SalvarConsultaRequest request, int usuarioId, CancellationToken ct = default);
    Task<ConsultaResponse> ReagendarAsync(int id, SalvarConsultaRequest request, CancellationToken ct = default);
    Task<ConsultaResponse> ConfirmarAsync(int id, CancellationToken ct = default);
    Task<ConsultaResponse> CancelarAsync(int id, CancelarConsultaRequest request, int usuarioId,
        CancellationToken ct = default);
}

public class ConsultaService(
    IConsultaRepository consultas,
    IAnimalRepository animais,
    IFuncionarioRepository funcionarios,
    TimeProvider tempo) : IConsultaService
{
    // RN05
    private static readonly TimeSpan AntecedenciaMinimaCancelamento = TimeSpan.FromHours(2);

    public Task<IReadOnlyList<ConsultaResponse>> ListarAsync(ListarConsultasQuery filtro, CancellationToken ct = default) =>
        consultas.ListarAsync(Fuso.ParaUtc(filtro.Inicio), Fuso.ParaUtc(filtro.Fim), filtro, ct);

    public async Task<ConsultaResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await consultas.GetResponseAsync(id, ct) ?? throw NaoEncontrada();

    public async Task<ConsultaResponse> AgendarAsync(SalvarConsultaRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        await ValidarVinculosAsync(request, ct);
        var consulta = request.ToEntity(usuarioId, tempo.GetUtcNow().UtcDateTime);

        await using var transacao = await consultas.IniciarTransacaoSerializavelAsync(ct);
        await GarantirHorarioLivreAsync(consulta, ct);
        await consultas.AddAsync(consulta, ct);
        await consultas.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);

        return await ObterAsync(consulta.Id, ct);
    }

    // Reagendar = mudar data, horário, duração, veterinário ou dados do atendimento (RF03).
    public async Task<ConsultaResponse> ReagendarAsync(int id, SalvarConsultaRequest request,
        CancellationToken ct = default)
    {
        var consulta = await consultas.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        GarantirAlteravel(consulta);
        await ValidarVinculosAsync(request, ct, animalAtual: consulta.AnimalId);

        var mudouHorario = Fuso.ParaUtc(request.DataHora!.Value) != consulta.DataHora
                           || (request.DuracaoMinutos ?? Consulta.DuracaoPadraoMinutos) != consulta.DuracaoMinutos
                           || request.VeterinarioId != consulta.VeterinarioId;

        await using var transacao = await consultas.IniciarTransacaoSerializavelAsync(ct);
        request.AplicarEm(consulta);
        await GarantirHorarioLivreAsync(consulta, ct);
        // Novo horário precisa de nova confirmação do tutor.
        if (mudouHorario) consulta.Status = StatusConsulta.Agendada;
        await consultas.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);

        return await ObterAsync(id, ct);
    }

    public async Task<ConsultaResponse> ConfirmarAsync(int id, CancellationToken ct = default)
    {
        var consulta = await consultas.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        GarantirAlteravel(consulta);
        consulta.Status = StatusConsulta.Confirmada;
        await consultas.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    public async Task<ConsultaResponse> CancelarAsync(int id, CancelarConsultaRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var consulta = await consultas.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        GarantirAlteravel(consulta);

        var agora = tempo.GetUtcNow().UtcDateTime;
        var antecedencia = consulta.DataHora - agora;
        if (antecedencia < AntecedenciaMinimaCancelamento)
            throw new RegraNegocioException(antecedencia <= TimeSpan.Zero
                ? "Não é possível cancelar uma consulta cujo horário já passou."
                : "O cancelamento só é permitido com pelo menos 2 horas de antecedência " +
                  $"(faltam {FormatarTempo(antecedencia)} para a consulta).");

        // RN06: data, hora, motivo e responsável pelo cancelamento.
        consulta.Status = StatusConsulta.Cancelada;
        consulta.DataCancelamento = agora;
        consulta.MotivoCancelamento = request.Motivo.Trim();
        consulta.CanceladoPorId = usuarioId;
        await consultas.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN04: o mesmo veterinário não pode ter duas consultas com horários sobrepostos.
    private async Task GarantirHorarioLivreAsync(Consulta consulta, CancellationToken ct)
    {
        var conflito = await consultas.BuscarConflitoAsync(consulta.VeterinarioId, consulta.DataHora, consulta.Fim,
            ignorarId: consulta.Id == 0 ? null : consulta.Id, ct);
        if (conflito is not null) throw ConflitoDeHorario(conflito);
    }

    // Também usada pelo retorno agendado no encerramento do prontuário (RN22).
    public static ConflitoException ConflitoDeHorario(Consulta conflito) =>
        new("O veterinário já tem uma consulta nesse horário " +
            $"({Fuso.Hora(conflito.DataHora)} às {Fuso.Hora(conflito.Fim)}). Escolha outro horário ou veterinário.");

    // RF03 associa animal (e, por ele, o tutor) e veterinário: ambos precisam existir e estar ativos.
    private async Task ValidarVinculosAsync(SalvarConsultaRequest request, CancellationToken ct, int? animalAtual = null)
    {
        if (request.AnimalId != animalAtual)
        {
            var animal = await animais.GetByIdAsync(request.AnimalId, ct)
                         ?? throw new RegraNegocioException("O paciente informado não existe.");
            if (!animal.Ativo) throw new RegraNegocioException("O paciente informado está inativo.");
            if (!animal.Tutor.Ativo) throw new RegraNegocioException("O responsável pelo paciente está inativo.");
        }

        if (!await funcionarios.EhVeterinarioAtivoAsync(request.VeterinarioId, ct))
            throw new RegraNegocioException("O profissional informado não é um veterinário ativo.");
    }

    private static void GarantirAlteravel(Consulta consulta)
    {
        // RF04: depois de iniciado o atendimento, a consulta fica atrelada ao prontuário.
        if (consulta.Prontuario is not null && consulta.PodeSerAlterada)
            throw new RegraNegocioException(
                "O atendimento desta consulta já foi iniciado; ela não pode mais ser reagendada ou cancelada.");
        if (!consulta.PodeSerAlterada)
            throw new RegraNegocioException(consulta.Status == StatusConsulta.Cancelada
                ? "Esta consulta foi cancelada e não pode mais ser alterada."
                : "Esta consulta já foi encerrada e não pode mais ser alterada.");
    }

    private static string FormatarTempo(TimeSpan t) =>
        t.TotalMinutes < 60 ? $"{(int)t.TotalMinutes} min" : $"{(int)t.TotalHours} h {t.Minutes:00} min";

    private static NaoEncontradoException NaoEncontrada() => new("Consulta não encontrada.");
}
