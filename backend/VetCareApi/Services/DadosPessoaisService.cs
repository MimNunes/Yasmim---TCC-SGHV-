using Microsoft.AspNetCore.Identity;
using VetCareApi.DTOs.DadosPessoais;
using VetCareApi.DTOs.Financeiro;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Repositories;

namespace VetCareApi.Services;

// Direitos do titular previstos na LGPD (Lei nº 13.709/2018, art. 18) para os tutores, que são os titulares
// de dados pessoais atendidos pela clínica:
// - acesso e portabilidade (II e V): cópia dos dados em formato estruturado, pedida pelo próprio tutor na área
//   do tutor ou pelo administrador, quando o pedido chega à recepção;
// - eliminação (VI): anonimização do cadastro pelo administrador. Os registros clínicos e financeiros são
//   conservados para cumprimento de obrigação legal ou regulatória (art. 16, I), mas deixam de identificar
//   o titular: nome, CPF, telefone, e-mail, endereço e login são apagados.
public interface IDadosPessoaisService
{
    Task<DadosTitularResponse> ExportarAsync(int tutorId, CancellationToken ct = default);
    Task AnonimizarAsync(int tutorId, CancellationToken ct = default);
}

public class DadosPessoaisService(
    ITutorRepository tutores,
    IDadosPessoaisRepository dadosPessoais,
    IAreaTutorRepository areaTutor,
    IFinanceiroRepository financeiro,
    IRefreshTokenRepository refreshTokens,
    ITutorService tutorService,
    IAnimalService animalService,
    IVacinacaoService vacinacaoService,
    UserManager<Usuario> userManager,
    TimeProvider tempo) : IDadosPessoaisService
{
    public const string NomeAnonimizado = "Titular anonimizado";

    public async Task<DadosTitularResponse> ExportarAsync(int tutorId, CancellationToken ct = default)
    {
        var cadastro = await tutorService.ObterAsync(tutorId, ct);

        var animais = new List<AnimalDoTitular>();
        foreach (var animalId in await dadosPessoais.ListarIdsDosAnimaisAsync(tutorId, ct))
            animais.Add(new AnimalDoTitular(
                await animalService.ObterAsync(animalId, ct),
                await vacinacaoService.ListarPorAnimalAsync(animalId, ct),
                await areaTutor.ListarAtendimentosAsync(animalId, ct)));

        // Cobranças em páginas de 100 (limite da listagem).
        var cobrancas = new List<CobrancaResumoResponse>();
        for (var pagina = 1; ; pagina++)
        {
            var resultado = await financeiro.ListarAsync(
                new ListarCobrancasQuery { TutorId = tutorId, Pagina = pagina, TamanhoPagina = 100 }, ct);
            cobrancas.AddRange(resultado.Itens);
            if (cobrancas.Count >= resultado.Total || resultado.Itens.Count == 0) break;
        }

        return new DadosTitularResponse(
            tempo.GetUtcNow().UtcDateTime,
            "VetCare — Sistema de Gerenciamento para Hospital Veterinário",
            cadastro,
            animais,
            await dadosPessoais.ListarConsultasAsync(tutorId, ct),
            cobrancas);
    }

    public async Task AnonimizarAsync(int tutorId, CancellationToken ct = default)
    {
        var tutor = await tutores.GetByIdAsync(tutorId, ct)
                    ?? throw new NaoEncontradoException("Responsável não encontrado.");
        if (tutor.DataAnonimizacao is not null)
            throw new RegraNegocioException("Os dados deste responsável já foram anonimizados.");

        // Pendências que ainda exigem identificar e contatar o responsável.
        if (await dadosPessoais.TemSaldoDevedorAsync(tutorId, ct))
            throw new RegraNegocioException(
                "O responsável tem cobranças com saldo devedor. Quite ou registre o desconto antes de anonimizar.");
        if (await dadosPessoais.TemConsultaPendenteAsync(tutorId, ct))
            throw new RegraNegocioException(
                "O responsável tem consultas agendadas. Cancele-as antes de anonimizar os dados.");
        if (await dadosPessoais.TemInternacaoAtivaAsync(tutorId, ct))
            throw new RegraNegocioException(
                "Um paciente deste responsável está internado. Registre a alta antes de anonimizar os dados.");

        var agora = tempo.GetUtcNow().UtcDateTime;
        // Marcador único que não é um CPF (tem letra): mantém o índice único e nunca coincide com um titular real.
        var marcador = $"X{tutorId:D10}";

        await using var transacao = await tutores.IniciarTransacaoAsync(ct);

        tutor.Nome = NomeAnonimizado;
        tutor.Cpf = marcador;
        tutor.Telefone = string.Empty;
        tutor.Email = null;
        tutor.Cep = tutor.Logradouro = tutor.Numero = tutor.Complemento = tutor.Bairro = tutor.Cidade = tutor.Uf = null;
        tutor.Ativo = false;
        tutor.DataAnonimizacao = agora;

        // O histórico clínico dos animais é mantido; eles deixam de aparecer nas buscas e na agenda.
        foreach (var animal in await dadosPessoais.ListarAnimaisAsync(tutorId, ct))
            animal.Ativo = false;

        // O login do tutor deixa de existir na prática: sem nome, CPF, e-mail e senha, e inativo (RN19).
        if (tutor.Usuario is { } usuario)
        {
            usuario.Nome = NomeAnonimizado;
            usuario.Cpf = marcador;
            usuario.Ativo = false;
            var emailFicticio = $"anonimizado-{usuario.Id}@anonimizado.invalid";
            Verificar(await userManager.SetEmailAsync(usuario, emailFicticio));
            Verificar(await userManager.SetUserNameAsync(usuario, emailFicticio));
            if (await userManager.HasPasswordAsync(usuario))
                Verificar(await userManager.RemovePasswordAsync(usuario));
            await refreshTokens.RevogarTodosDoUsuarioAsync(usuario.Id, agora, ct);
        }

        await tutores.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
    }

    private static void Verificar(IdentityResult resultado)
    {
        if (!resultado.Succeeded)
            throw new RegraNegocioException(string.Join(" ", resultado.Errors.Select(e => e.Description)));
    }
}
