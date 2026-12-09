using VetCareApi.DTOs.Mappings;
using VetCareApi.DTOs.Prontuarios;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Repositories;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IProntuarioService
{
    Task<IReadOnlyList<ProntuarioResumoResponse>> ListarPorAnimalAsync(int animalId, CancellationToken ct = default);
    Task<ProntuarioResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<ProntuarioResponse> AbrirAsync(AbrirProntuarioRequest request, int usuarioId, CancellationToken ct = default);
    Task<ProntuarioResponse> SalvarAsync(int id, SalvarProntuarioRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ProntuarioResponse> EncerrarAsync(int id, EncerrarProntuarioRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ProntuarioResponse> AditarAsync(int id, AditamentoRequest request, int usuarioId,
        CancellationToken ct = default);
}

public class ProntuarioService(
    IProntuarioRepository prontuarios,
    IConsultaRepository consultas,
    IFuncionarioRepository funcionarios,
    IFinanceiroService financeiro,
    TimeProvider tempo) : IProntuarioService
{
    public Task<IReadOnlyList<ProntuarioResumoResponse>> ListarPorAnimalAsync(int animalId,
        CancellationToken ct = default) =>
        prontuarios.ListarPorAnimalAsync(animalId, ct);

    public async Task<ProntuarioResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await prontuarios.GetResponseAsync(id, ct) ?? throw NaoEncontrado();

    // O atendimento começa a partir da consulta agendada (diagrama: Consulta 1 — Prontuário).
    public async Task<ProntuarioResponse> AbrirAsync(AbrirProntuarioRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await VeterinarioAtivoAsync(usuarioId, ct);
        var consulta = await consultas.GetByIdAsync(request.ConsultaId, ct)
                       ?? throw new NaoEncontradoException("Consulta não encontrada.");

        if (consulta.Status == StatusConsulta.Cancelada)
            throw new RegraNegocioException("Esta consulta foi cancelada e não pode ser atendida.");
        if (await prontuarios.ExisteParaConsultaAsync(consulta.Id, ct))
            throw new ConflitoException("Esta consulta já tem um prontuário. Abra o prontuário existente.");
        if (!consulta.PodeSerAlterada)
            throw new RegraNegocioException("Esta consulta já foi encerrada.");

        var agora = tempo.GetUtcNow().UtcDateTime;
        if (Fuso.ParaBrasilia(consulta.DataHora).Date > Fuso.ParaBrasilia(agora).Date)
            throw new RegraNegocioException(
                "O atendimento só pode ser iniciado no dia da consulta. Em emergências, agende uma consulta para agora.");

        var prontuario = new Prontuario
        {
            ConsultaId = consulta.Id,
            VeterinarioId = veterinarioId,
            DataAbertura = agora
        };
        await prontuarios.AddAsync(prontuario, ct);
        await prontuarios.SaveChangesAsync(ct);
        return await ObterAsync(prontuario.Id, ct);
    }

    // RN07 e RN08: só veterinário ativo edita, e só enquanto o prontuário estiver aberto.
    public async Task<ProntuarioResponse> SalvarAsync(int id, SalvarProntuarioRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        await VeterinarioAtivoAsync(usuarioId, ct);
        var prontuario = await prontuarios.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirAberto(prontuario);

        request.AplicarEm(prontuario);
        await prontuarios.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    public async Task<ProntuarioResponse> EncerrarAsync(int id, EncerrarProntuarioRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        await VeterinarioAtivoAsync(usuarioId, ct);
        var prontuario = await prontuarios.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirAberto(prontuario);

        request.AplicarEm(prontuario);
        // RN09: sem diagnóstico ou evolução clínica não há encerramento.
        if (prontuario.Diagnostico is null && prontuario.EvolucaoClinica is null)
            throw new RegraNegocioException(
                "Para encerrar o atendimento, preencha o diagnóstico ou a evolução clínica.");

        var agora = tempo.GetUtcNow().UtcDateTime;

        // Serializável por causa do retorno: a checagem de horário livre (RN04) e a gravação ficam juntas.
        await using var transacao = await consultas.IniciarTransacaoSerializavelAsync(ct);

        if (request.Retorno is { } retorno)
            prontuario.RetornoConsulta = await AgendarRetornoAsync(prontuario, retorno, usuarioId, agora, ct);

        prontuario.DataEncerramento = agora;
        prontuario.Consulta.Status = StatusConsulta.Realizada;
        // RN15: a cobrança do atendimento nasce aqui, na mesma transação do encerramento.
        await financeiro.GerarParaAtendimentoAsync(prontuario, ct);

        await prontuarios.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN08: depois de encerrado, correções só como aditamento, com o profissional responsável.
    public async Task<ProntuarioResponse> AditarAsync(int id, AditamentoRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await VeterinarioAtivoAsync(usuarioId, ct);
        var prontuario = await prontuarios.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        if (!prontuario.Encerrado)
            throw new RegraNegocioException(
                "O prontuário ainda está aberto: edite o registro diretamente. Aditamentos são para prontuários encerrados.");

        await prontuarios.AddAditamentoAsync(new AditamentoProntuario
        {
            ProntuarioId = id,
            VeterinarioId = veterinarioId,
            Texto = request.Texto.Trim(),
            DataRegistro = tempo.GetUtcNow().UtcDateTime
        }, ct);
        await prontuarios.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN22: o retorno entra na agenda do veterinário que atendeu, respeitando a RN04.
    private async Task<Consulta> AgendarRetornoAsync(Prontuario prontuario, RetornoRequest retorno, int usuarioId,
        DateTime agora, CancellationToken ct)
    {
        var consulta = new Consulta
        {
            AnimalId = prontuario.Consulta.AnimalId,
            VeterinarioId = prontuario.VeterinarioId,
            DataHora = Fuso.ParaUtc(retorno.DataHora!.Value),
            DuracaoMinutos = retorno.DuracaoMinutos ?? Consulta.DuracaoPadraoMinutos,
            Tipo = TipoConsulta.Retorno,
            Motivo = string.IsNullOrWhiteSpace(retorno.Motivo)
                ? $"Retorno do atendimento de {Fuso.ParaBrasilia(prontuario.Consulta.DataHora):dd/MM/yyyy}"
                : retorno.Motivo.Trim(),
            AgendadoPorId = usuarioId,
            DataCriacao = agora
        };

        var conflito = await consultas.BuscarConflitoAsync(consulta.VeterinarioId, consulta.DataHora, consulta.Fim,
            ignorarId: null, ct);
        if (conflito is not null) throw ConsultaService.ConflitoDeHorario(conflito);

        await consultas.AddAsync(consulta, ct);
        // TODO: RN22 — notificar o tutor sobre o retorno (depende do RF12).
        return consulta;
    }

    // RN07: além do perfil exigido no controller, confere que é um veterinário ativo cadastrado.
    private async Task<int> VeterinarioAtivoAsync(int usuarioId, CancellationToken ct) =>
        await funcionarios.GetIdVeterinarioAtivoPorUsuarioAsync(usuarioId, ct)
        ?? throw new RegraNegocioException("Somente veterinários ativos podem registrar prontuários.");

    // RN08
    private static void GarantirAberto(Prontuario prontuario)
    {
        if (prontuario.Encerrado)
            throw new ConflitoException(
                "Este prontuário está encerrado e não pode ser alterado. Registre a correção como aditamento.");
    }

    private static NaoEncontradoException NaoEncontrado() => new("Prontuário não encontrado.");
}
