using VetCareApi.DTOs.Internacoes;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;

namespace VetCareApi.Services;

public interface IInternacaoService
{
    Task<IReadOnlyList<LeitoResponse>> ListarLeitosAsync(bool incluirInativos, CancellationToken ct = default);
    Task<LeitoResponse> CriarLeitoAsync(SalvarLeitoRequest request, CancellationToken ct = default);
    Task AlterarSituacaoLeitoAsync(int id, bool ativo, CancellationToken ct = default);
    Task<IReadOnlyList<InternacaoResponse>> ListarAsync(ListarInternacoesQuery filtro, CancellationToken ct = default);
    Task<InternacaoResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<InternacaoResponse> InternarAsync(InternarRequest request, int usuarioId, CancellationToken ct = default);
    Task<InternacaoResponse> AlterarStatusAsync(int id, AlterarStatusInternacaoRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<InternacaoResponse> DarAltaAsync(int id, AltaRequest request, int usuarioId, CancellationToken ct = default);
}

public class InternacaoService(
    IInternacaoRepository internacoes,
    IAnimalRepository animais,
    IFuncionarioRepository funcionarios,
    TimeProvider tempo) : IInternacaoService
{
    public Task<IReadOnlyList<LeitoResponse>> ListarLeitosAsync(bool incluirInativos,
        CancellationToken ct = default) =>
        internacoes.ListarLeitosAsync(incluirInativos, ct);

    public async Task<LeitoResponse> CriarLeitoAsync(SalvarLeitoRequest request, CancellationToken ct = default)
    {
        var identificacao = request.Identificacao.Trim();
        if (await internacoes.ExisteLeitoAsync(identificacao, ct))
            throw new ConflitoException($"Já existe um leito \"{identificacao}\".");

        var leito = new Leito { Identificacao = identificacao };
        await internacoes.AddLeitoAsync(leito, ct);
        await internacoes.SaveChangesAsync(ct);
        return new LeitoResponse(leito.Id, leito.Identificacao, true, null, null, null, null);
    }

    // Um leito ocupado não sai de uso: primeiro a alta (ou a transferência, fora da versão implementada).
    public async Task AlterarSituacaoLeitoAsync(int id, bool ativo, CancellationToken ct = default)
    {
        var leito = await internacoes.GetLeitoAsync(id, ct) ?? throw new NaoEncontradoException("Leito não encontrado.");
        if (!ativo && await internacoes.GetAtivaNoLeitoAsync(id, ct) is not null)
            throw new RegraNegocioException("O leito está ocupado. Dê alta ao paciente antes de inativá-lo.");
        leito.Ativo = ativo;
        await internacoes.SaveChangesAsync(ct);
    }

    public Task<IReadOnlyList<InternacaoResponse>> ListarAsync(ListarInternacoesQuery filtro,
        CancellationToken ct = default) =>
        internacoes.ListarAsync(filtro, ct);

    public async Task<InternacaoResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await internacoes.GetResponseAsync(id, ct) ?? throw NaoEncontrada();

    // RF05: internação pelo veterinário ativo (caso de uso "Gerenciar internação", critério da RN07).
    public async Task<InternacaoResponse> InternarAsync(InternarRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await VeterinarioAtivoAsync(usuarioId, ct);
        var animal = await animais.GetByIdAsync(request.AnimalId, ct)
                     ?? throw new NaoEncontradoException("Paciente não encontrado.");
        if (!animal.Ativo)
            throw new RegraNegocioException("O paciente está inativo. Reative o cadastro para interná-lo.");

        await using var transacao = await internacoes.IniciarTransacaoSerializavelAsync(ct);

        var leito = await internacoes.GetLeitoAsync(request.LeitoId, ct)
                    ?? throw new NaoEncontradoException("Leito não encontrado.");
        if (!leito.Ativo) throw new RegraNegocioException($"O leito {leito.Identificacao} está fora de uso.");

        // RN10: leito livre antes de internar.
        if (await internacoes.GetAtivaNoLeitoAsync(leito.Id, ct) is { } ocupante)
            throw new ConflitoException(
                $"O leito {leito.Identificacao} está ocupado por {ocupante.Animal.Nome}. Escolha um leito livre.");
        if (await internacoes.GetAtivaDoAnimalAsync(animal.Id, ct) is { } atual)
            throw new ConflitoException($"{animal.Nome} já está internado(a) no leito {atual.Leito.Identificacao}.");

        var internacao = new Internacao
        {
            AnimalId = animal.Id,
            LeitoId = leito.Id,
            VeterinarioId = veterinarioId,
            DataEntrada = tempo.GetUtcNow().UtcDateTime,
            Motivo = request.Motivo.Trim(),
            Status = request.Status
        };
        await internacoes.AddAsync(internacao, ct);
        await internacoes.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        return await ObterAsync(internacao.Id, ct);
    }

    public async Task<InternacaoResponse> AlterarStatusAsync(int id, AlterarStatusInternacaoRequest request,
        int usuarioId, CancellationToken ct = default)
    {
        await VeterinarioAtivoAsync(usuarioId, ct);
        var internacao = await AtivaAsync(id, ct);
        internacao.Status = request.Status;
        await internacoes.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RN11: a alta exige o veterinário responsável (quem a registra) e a data de saída (a do registro).
    public async Task<InternacaoResponse> DarAltaAsync(int id, AltaRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await VeterinarioAtivoAsync(usuarioId, ct);
        var internacao = await AtivaAsync(id, ct);
        internacao.DataSaida = tempo.GetUtcNow().UtcDateTime;
        internacao.VeterinarioAltaId = veterinarioId;
        internacao.ResumoAlta = request.ResumoAlta.Trim();
        await internacoes.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    private async Task<Internacao> AtivaAsync(int id, CancellationToken ct)
    {
        var internacao = await internacoes.GetByIdAsync(id, ct) ?? throw NaoEncontrada();
        if (!internacao.Ativa) throw new RegraNegocioException("Esta internação já foi encerrada com alta.");
        return internacao;
    }

    private async Task<int> VeterinarioAtivoAsync(int usuarioId, CancellationToken ct) =>
        await funcionarios.GetIdVeterinarioAtivoPorUsuarioAsync(usuarioId, ct)
        ?? throw new RegraNegocioException("Somente veterinários ativos podem gerenciar internações.");

    private static NaoEncontradoException NaoEncontrada() => new("Internação não encontrada.");
}
