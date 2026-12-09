using VetCareApi.DTOs.Comum;
using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Exames;

// Filtros da lista do protótipo de exames: Todos, Aguardando, Concluídos, Alterados.
public enum FiltroSituacaoExame
{
    Aguardando = 1,
    Concluidos = 2,
    Alterados = 3,
    Cancelados = 4
}

// Busca por paciente, responsável (nome ou CPF) ou nome do exame (RF14).
public class ListarExamesQuery : FiltroPaginado
{
    public FiltroSituacaoExame? Situacao { get; set; }
    public int? AnimalId { get; set; }
    public int? ProntuarioId { get; set; }
}

// O solicitante é sempre o veterinário logado.
public record SolicitarExameRequest(
    int AnimalId,
    int? ProntuarioId,
    string Tipo,
    CategoriaExame Categoria,
    PrioridadeExame Prioridade,
    // "Previsão de resultado" do protótipo (24 horas, 48 horas…).
    int? PrazoHoras,
    string? HipoteseDiagnostica,
    string? ObservacoesLaboratorio);

public record ParametroExameRequest(string Nome, string Resultado, string? Referencia, SituacaoParametro Situacao);

// Registrar (ou corrigir) o resultado conclui o exame.
public record RegistrarResultadoRequest(string? Laudo, IReadOnlyList<ParametroExameRequest>? Parametros);

public record InterpretacaoExameRequest(string Interpretacao);

public record CancelarExameRequest(string Motivo);

public record ParametroExameResponse(
    int Id, string Nome, string Resultado, string? Referencia, SituacaoParametro Situacao);

public record ArquivoExameResponse(
    int Id, string NomeOriginal, string TipoConteudo, long TamanhoBytes, DateTime DataEnvio, string EnviadoPorNome);

public record ExameResumoResponse(
    int Id,
    string Tipo,
    CategoriaExame Categoria,
    PrioridadeExame Prioridade,
    StatusExame Status,
    bool Alterado,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    string? AnimalRaca,
    string VeterinarioNome,
    DateTime DataSolicitacao,
    DateTime? DataResultado);

public record ExameResponse(
    int Id,
    string Tipo,
    CategoriaExame Categoria,
    PrioridadeExame Prioridade,
    StatusExame Status,
    bool Alterado,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    string? AnimalRaca,
    DateOnly AnimalDataNascimento,
    string? AnimalAlergias,
    int TutorId,
    string TutorNome,
    int? ProntuarioId,
    int VeterinarioSolicitanteId,
    string VeterinarioNome,
    string? VeterinarioCrmv,
    string? HipoteseDiagnostica,
    string? ObservacoesLaboratorio,
    DateTime DataSolicitacao,
    DateTime? PrevisaoResultado,
    DateTime? DataResultado,
    string? ResultadoRegistradoPorNome,
    string? Laudo,
    IReadOnlyList<ParametroExameResponse> Parametros,
    IReadOnlyList<ArquivoExameResponse> Arquivos,
    string? Interpretacao,
    DateTime? DataInterpretacao,
    string? InterpretadoPorNome,
    DateTime? DataCancelamento,
    string? MotivoCancelamento,
    string? CanceladoPorNome);

// Cartões do topo do protótipo de exames.
public record IndicadoresExamesResponse(int TotalMes, int Aguardando, int ConcluidosMes, int AlteradosMes);

// Conteúdo de um arquivo de resultado, para o controller devolver com File().
public record ConteudoArquivo(Stream Conteudo, string TipoConteudo, string NomeOriginal);
