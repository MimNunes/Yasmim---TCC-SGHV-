namespace VetCareApi.Models;

// Registro clínico de um atendimento (classe Prontuário do diagrama). RF04.
// Nasce sempre de uma consulta da agenda — inclusive em emergências, que também são agendadas.
// Um prontuário por consulta: correções depois do encerramento são aditamentos (RN08).
public class Prontuario
{
    public int Id { get; set; }

    public int ConsultaId { get; set; }
    public Consulta Consulta { get; set; } = null!;

    // RN07: veterinário que abriu o atendimento.
    public int VeterinarioId { get; set; }
    public Funcionario Veterinario { get; set; } = null!;

    public DateTime DataAbertura { get; set; }
    public DateTime? DataEncerramento { get; set; }

    public string? Anamnese { get; set; }
    public string? Diagnostico { get; set; }
    public string? EvolucaoClinica { get; set; }
    // RF04 cita "tratamentos"; não consta do diagrama.
    public string? Tratamento { get; set; }

    // RN22: consulta de retorno criada no encerramento.
    public int? RetornoConsultaId { get; set; }
    public Consulta? RetornoConsulta { get; set; }

    public List<AditamentoProntuario> Aditamentos { get; set; } = [];

    // RF04 cita "exames realizados": exames solicitados durante este atendimento (RF15).
    public List<Exame> Exames { get; set; } = [];

    // RF04 cita "prescrições médicas": receituários emitidos neste atendimento (RF06).
    public List<Receituario> Receituarios { get; set; } = [];

    // RN08: encerrado = imutável. Derivado da data, não persistido (evita estado contraditório).
    public bool Encerrado => DataEncerramento is not null;
}

// RN08: correção de prontuário encerrado, com o profissional responsável.
public class AditamentoProntuario
{
    public int Id { get; set; }

    public int ProntuarioId { get; set; }
    public Prontuario Prontuario { get; set; } = null!;

    public int VeterinarioId { get; set; }
    public Funcionario Veterinario { get; set; } = null!;

    public string Texto { get; set; } = string.Empty;
    public DateTime DataRegistro { get; set; }
}
