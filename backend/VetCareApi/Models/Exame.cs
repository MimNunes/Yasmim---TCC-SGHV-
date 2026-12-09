using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Exame laboratorial ou de imagem (classe Exame do diagrama). RF15.
// Pertence ao paciente; quando solicitado durante um atendimento, fica ligado ao prontuário (RF04).
public class Exame
{
    public int Id { get; set; }

    public int AnimalId { get; set; }
    public Animal Animal { get; set; } = null!;

    // Diagrama: Prontuário 1:N Exame. Opcional para permitir a solicitação fora do atendimento
    // (protótipo "Solicitar exame", que parte da busca do paciente).
    public int? ProntuarioId { get; set; }
    public Prontuario? Prontuario { get; set; }

    public int VeterinarioSolicitanteId { get; set; }
    public Funcionario VeterinarioSolicitante { get; set; } = null!;

    // "tipo" do diagrama: nome do exame (ex.: "Hemograma completo").
    public string Tipo { get; set; } = string.Empty;
    public CategoriaExame Categoria { get; set; }
    public PrioridadeExame Prioridade { get; set; } = PrioridadeExame.Normal;
    public string? HipoteseDiagnostica { get; set; }
    public string? ObservacoesLaboratorio { get; set; }

    public DateTime DataSolicitacao { get; set; }
    public DateTime? PrevisaoResultado { get; set; }
    public StatusExame Status { get; set; } = StatusExame.Solicitado;

    // "resultados" do diagrama: laudo descritivo + tabela de parâmetros + arquivos anexados.
    public DateTime? DataResultado { get; set; }
    public string? Laudo { get; set; }
    public int? ResultadoRegistradoPorId { get; set; }
    public Usuario? ResultadoRegistradoPor { get; set; }
    public List<ParametroExame> Parametros { get; set; } = [];
    public List<ArquivoExame> Arquivos { get; set; } = [];

    // "Interpretação do veterinário" (protótipo).
    public string? Interpretacao { get; set; }
    public DateTime? DataInterpretacao { get; set; }
    public int? InterpretadoPorId { get; set; }
    public Funcionario? InterpretadoPor { get; set; }

    public DateTime? DataCancelamento { get; set; }
    public string? MotivoCancelamento { get; set; }
    public int? CanceladoPorId { get; set; }
    public Usuario? CanceladoPor { get; set; }
}

// Linha da tabela de resultados: parâmetro, valor, faixa de referência e situação.
public class ParametroExame
{
    public int Id { get; set; }
    public int ExameId { get; set; }
    public Exame Exame { get; set; } = null!;

    public int Ordem { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Resultado { get; set; } = string.Empty;
    public string? Referencia { get; set; }
    public SituacaoParametro Situacao { get; set; } = SituacaoParametro.Normal;
}

// Arquivo do resultado (PDF do laboratório, imagem de raio-X). O conteúdo fica fora do wwwroot
// e só é servido por endpoint autenticado (RNF02).
public class ArquivoExame
{
    public int Id { get; set; }
    public int ExameId { get; set; }
    public Exame Exame { get; set; } = null!;

    public string NomeOriginal { get; set; } = string.Empty;
    // Nome gerado (GUID): o nome enviado pelo usuário nunca vira caminho no disco.
    public string NomeArmazenado { get; set; } = string.Empty;
    public string TipoConteudo { get; set; } = string.Empty;
    public long TamanhoBytes { get; set; }

    public DateTime DataEnvio { get; set; }
    public int EnviadoPorId { get; set; }
    public Usuario EnviadoPor { get; set; } = null!;
}
