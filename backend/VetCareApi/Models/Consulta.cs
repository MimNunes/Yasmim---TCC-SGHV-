using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Agendamento de atendimento (classe Consulta do diagrama). RF03.
// O tutor vem do Animal (RF03 associa animal, tutor e veterinário).
public class Consulta
{
    public int Id { get; set; }

    public int AnimalId { get; set; }
    public Animal Animal { get; set; } = null!;

    // Funcionário com perfil Veterinario.
    public int VeterinarioId { get; set; }
    public Funcionario Veterinario { get; set; } = null!;

    // Início em UTC. O intervalo ocupado é [DataHora, DataHora + DuracaoMinutos) — base da RN04.
    public DateTime DataHora { get; set; }
    public int DuracaoMinutos { get; set; } = DuracaoPadraoMinutos;

    public TipoConsulta Tipo { get; set; }
    public StatusConsulta Status { get; set; } = StatusConsulta.Agendada;
    public string? Motivo { get; set; }
    public string? Observacoes { get; set; }

    public DateTime DataCriacao { get; set; }
    public int AgendadoPorId { get; set; }
    public Usuario AgendadoPor { get; set; } = null!;

    // RN06: todo cancelamento guarda quando, por quem e por quê.
    public DateTime? DataCancelamento { get; set; }
    public string? MotivoCancelamento { get; set; }
    public int? CanceladoPorId { get; set; }
    public Usuario? CanceladoPor { get; set; }

    // RF04: prontuário do atendimento, aberto pelo veterinário a partir desta consulta.
    public Prontuario? Prontuario { get; set; }

    public const int DuracaoPadraoMinutos = 30;

    public DateTime Fim => DataHora.AddMinutes(DuracaoMinutos);

    public bool PodeSerAlterada => Status is StatusConsulta.Agendada or StatusConsulta.Confirmada;
}
