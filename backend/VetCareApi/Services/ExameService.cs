using Microsoft.Extensions.Options;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Exames;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Repositories;
using VetCareApi.Settings;
using VetCareApi.Utils;

namespace VetCareApi.Services;

public interface IExameService
{
    Task<PaginaResponse<ExameResumoResponse>> ListarAsync(ListarExamesQuery filtro, CancellationToken ct = default);
    Task<IndicadoresExamesResponse> ObterIndicadoresAsync(CancellationToken ct = default);
    Task<ExameResponse> ObterAsync(int id, CancellationToken ct = default);
    Task<ExameResponse> SolicitarAsync(SolicitarExameRequest request, int usuarioId, CancellationToken ct = default);
    Task<ExameResponse> RegistrarResultadoAsync(int id, RegistrarResultadoRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ExameResponse> InterpretarAsync(int id, InterpretacaoExameRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ExameResponse> CancelarAsync(int id, CancelarExameRequest request, int usuarioId,
        CancellationToken ct = default);
    Task<ExameResponse> AnexarArquivoAsync(int id, Stream conteudo, string nomeOriginal, long tamanho, int usuarioId,
        CancellationToken ct = default);
    Task<ExameResponse> RemoverArquivoAsync(int id, int arquivoId, CancellationToken ct = default);
    Task<ConteudoArquivo> AbrirArquivoAsync(int id, int arquivoId, CancellationToken ct = default);
}

public class ExameService(
    IExameRepository exames,
    IAnimalRepository animais,
    IProntuarioRepository prontuarios,
    IFuncionarioRepository funcionarios,
    IArmazenamentoArquivos armazenamento,
    IOptions<ArmazenamentoSettings> opcoesArmazenamento,
    TimeProvider tempo) : IExameService
{
    // Resultados de laboratório chegam em PDF; exames de imagem, em JPEG ou PNG.
    private static readonly Dictionary<string, (string TipoConteudo, byte[] Assinatura)> FormatosAceitos = new()
    {
        [".pdf"] = ("application/pdf", "%PDF"u8.ToArray()),
        [".jpg"] = ("image/jpeg", [0xFF, 0xD8, 0xFF]),
        [".jpeg"] = ("image/jpeg", [0xFF, 0xD8, 0xFF]),
        [".png"] = ("image/png", [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
    };

    public Task<PaginaResponse<ExameResumoResponse>> ListarAsync(ListarExamesQuery filtro,
        CancellationToken ct = default) =>
        exames.ListarAsync(filtro, ct);

    // "Este mês" no calendário de Brasília.
    public Task<IndicadoresExamesResponse> ObterIndicadoresAsync(CancellationToken ct = default)
    {
        var hoje = Fuso.ParaBrasilia(tempo.GetUtcNow().UtcDateTime);
        var inicioMes = TimeZoneInfo.ConvertTimeToUtc(new DateTime(hoje.Year, hoje.Month, 1), Fuso.Brasilia);
        return exames.ContarIndicadoresAsync(inicioMes, ct);
    }

    public async Task<ExameResponse> ObterAsync(int id, CancellationToken ct = default) =>
        await exames.GetResponseAsync(id, ct) ?? throw NaoEncontrado();

    // Solicitar exame é ato clínico: só veterinário ativo, que fica registrado como solicitante.
    public async Task<ExameResponse> SolicitarAsync(SolicitarExameRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await VeterinarioAtivoAsync(usuarioId, ct);

        var animal = await animais.GetByIdAsync(request.AnimalId, ct)
                     ?? throw new NaoEncontradoException("Paciente não encontrado.");
        if (!animal.Ativo)
            throw new RegraNegocioException("O paciente está inativo. Reative o cadastro para solicitar exames.");

        if (request.ProntuarioId is { } prontuarioId)
        {
            var prontuario = await prontuarios.GetByIdAsync(prontuarioId, ct)
                             ?? throw new NaoEncontradoException("Prontuário não encontrado.");
            if (prontuario.Consulta.AnimalId != animal.Id)
                throw new RegraNegocioException("O prontuário informado é de outro paciente.");
            // RN08: o prontuário encerrado não recebe novos registros; o exame é solicitado avulso.
            if (prontuario.Encerrado)
                throw new RegraNegocioException(
                    "O prontuário já foi encerrado. Solicite o exame sem vinculá-lo ao atendimento.");
        }

        var agora = tempo.GetUtcNow().UtcDateTime;
        var exame = request.ToEntity();
        exame.VeterinarioSolicitanteId = veterinarioId;
        exame.DataSolicitacao = agora;
        exame.PrevisaoResultado = request.PrazoHoras is { } horas ? agora.AddHours(horas) : null;

        await exames.AddAsync(exame, ct);
        await exames.SaveChangesAsync(ct);
        return await ObterAsync(exame.Id, ct);
    }

    // Qualquer funcionário registra o resultado recebido do laboratório; a interpretação é do veterinário.
    // Pode ser repetido para corrigir: a tabela de parâmetros é substituída e fica registrado quem alterou.
    public async Task<ExameResponse> RegistrarResultadoAsync(int id, RegistrarResultadoRequest request,
        int usuarioId, CancellationToken ct = default)
    {
        var exame = await exames.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirNaoCancelado(exame);

        var laudo = ExameMappings.Normalizar(request.Laudo);
        var parametros = request.Parametros.ToEntities();
        if (laudo is null && parametros.Count == 0 && exame.Arquivos.Count == 0)
            throw new RegraNegocioException(
                "Informe o laudo, ao menos um parâmetro ou anexe o arquivo do resultado para concluir o exame.");

        exames.RemoverParametros(exame.Parametros);
        exame.Parametros = parametros;
        exame.Laudo = laudo;
        exame.Status = StatusExame.Concluido;
        exame.DataResultado = tempo.GetUtcNow().UtcDateTime;
        exame.ResultadoRegistradoPorId = usuarioId;

        await exames.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    public async Task<ExameResponse> InterpretarAsync(int id, InterpretacaoExameRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        var veterinarioId = await VeterinarioAtivoAsync(usuarioId, ct);
        var exame = await exames.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        if (exame.Status != StatusExame.Concluido)
            throw new RegraNegocioException("Registre o resultado antes de interpretar o exame.");

        exame.Interpretacao = request.Interpretacao.Trim();
        exame.InterpretadoPorId = veterinarioId;
        exame.DataInterpretacao = tempo.GetUtcNow().UtcDateTime;

        await exames.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // Como na RN06 (consultas): o cancelamento guarda quando, por quem e por quê.
    public async Task<ExameResponse> CancelarAsync(int id, CancelarExameRequest request, int usuarioId,
        CancellationToken ct = default)
    {
        await VeterinarioAtivoAsync(usuarioId, ct);
        var exame = await exames.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        if (exame.Status != StatusExame.Solicitado)
            throw new RegraNegocioException(exame.Status == StatusExame.Cancelado
                ? "Este exame já foi cancelado."
                : "Este exame já tem resultado e não pode ser cancelado.");

        exame.Status = StatusExame.Cancelado;
        exame.DataCancelamento = tempo.GetUtcNow().UtcDateTime;
        exame.MotivoCancelamento = request.Motivo.Trim();
        exame.CanceladoPorId = usuarioId;

        await exames.SaveChangesAsync(ct);
        return await ObterAsync(id, ct);
    }

    // RF15: anexar o resultado. Tipo conferido pela extensão E pelo conteúdo (assinatura do arquivo),
    // para que um executável renomeado para .pdf não seja aceito.
    public async Task<ExameResponse> AnexarArquivoAsync(int id, Stream conteudo, string nomeOriginal, long tamanho,
        int usuarioId, CancellationToken ct = default)
    {
        var exame = await exames.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        GarantirNaoCancelado(exame);

        var limite = opcoesArmazenamento.Value.TamanhoMaximoBytes;
        if (tamanho <= 0) throw new RegraNegocioException("O arquivo está vazio.");
        if (tamanho > limite)
            throw new RegraNegocioException($"O arquivo excede o limite de {limite / (1024 * 1024)} MB.");

        var extensao = Path.GetExtension(nomeOriginal).ToLowerInvariant();
        if (!FormatosAceitos.TryGetValue(extensao, out var formato) ||
            !await ComecaComAsync(conteudo, formato.Assinatura, ct))
            throw new RegraNegocioException("Envie o resultado em PDF, JPG ou PNG.");

        var nomeArmazenado = await armazenamento.SalvarAsync(conteudo, extensao, ct);
        exame.Arquivos.Add(new ArquivoExame
        {
            NomeOriginal = Path.GetFileName(nomeOriginal),
            NomeArmazenado = nomeArmazenado,
            TipoConteudo = formato.TipoConteudo,
            TamanhoBytes = tamanho,
            DataEnvio = tempo.GetUtcNow().UtcDateTime,
            EnviadoPorId = usuarioId
        });

        try
        {
            await exames.SaveChangesAsync(ct);
        }
        catch
        {
            // Sem registro no banco, o arquivo ficaria órfão no disco.
            armazenamento.Excluir(nomeArmazenado);
            throw;
        }

        return await ObterAsync(id, ct);
    }

    // Arquivo enviado por engano: removível só enquanto o exame aguarda resultado.
    // Depois de concluído, o anexo faz parte do histórico clínico.
    public async Task<ExameResponse> RemoverArquivoAsync(int id, int arquivoId, CancellationToken ct = default)
    {
        var exame = await exames.GetByIdAsync(id, ct) ?? throw NaoEncontrado();
        var arquivo = exame.Arquivos.FirstOrDefault(a => a.Id == arquivoId)
                      ?? throw new NaoEncontradoException("Arquivo não encontrado.");
        if (exame.Status != StatusExame.Solicitado)
            throw new RegraNegocioException(
                "O exame já foi concluído: o arquivo faz parte do histórico e não pode ser removido.");

        exames.RemoverArquivo(arquivo);
        await exames.SaveChangesAsync(ct);
        armazenamento.Excluir(arquivo.NomeArmazenado);
        return await ObterAsync(id, ct);
    }

    public async Task<ConteudoArquivo> AbrirArquivoAsync(int id, int arquivoId, CancellationToken ct = default)
    {
        var arquivo = await exames.GetArquivoAsync(id, arquivoId, ct)
                      ?? throw new NaoEncontradoException("Arquivo não encontrado.");
        try
        {
            return new ConteudoArquivo(armazenamento.Abrir(arquivo.NomeArmazenado), arquivo.TipoConteudo,
                arquivo.NomeOriginal);
        }
        catch (FileNotFoundException)
        {
            throw new NaoEncontradoException("O arquivo não está mais disponível no servidor.");
        }
    }

    private static async Task<bool> ComecaComAsync(Stream conteudo, byte[] assinatura, CancellationToken ct)
    {
        var inicio = new byte[assinatura.Length];
        var lidos = await conteudo.ReadAtLeastAsync(inicio, inicio.Length, throwOnEndOfStream: false, ct);
        conteudo.Seek(0, SeekOrigin.Begin);
        return lidos == assinatura.Length && inicio.AsSpan().SequenceEqual(assinatura);
    }

    private async Task<int> VeterinarioAtivoAsync(int usuarioId, CancellationToken ct) =>
        await funcionarios.GetIdVeterinarioAtivoPorUsuarioAsync(usuarioId, ct)
        ?? throw new RegraNegocioException("Somente veterinários ativos podem solicitar, cancelar ou interpretar exames.");

    private static void GarantirNaoCancelado(Exame exame)
    {
        if (exame.Status == StatusExame.Cancelado)
            throw new RegraNegocioException("Este exame foi cancelado.");
    }

    private static NaoEncontradoException NaoEncontrado() => new("Exame não encontrado.");
}
