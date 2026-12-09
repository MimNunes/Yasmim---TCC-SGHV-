using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Consultas;

// Período da agenda. Datas em ISO 8601 com fuso ("…Z"); sem fuso, valem como horário de Brasília.
public class ListarConsultasQuery
{
    public DateTime Inicio { get; set; }
    public DateTime Fim { get; set; }
    public int? VeterinarioId { get; set; }
    public int? AnimalId { get; set; }
    public bool IncluirCanceladas { get; set; }
}

// Agendar e reagendar (RF03). DuracaoMinutos é opcional: 30 min por padrão.
public record SalvarConsultaRequest(
    int AnimalId,
    int VeterinarioId,
    DateTime? DataHora,
    int? DuracaoMinutos,
    TipoConsulta? Tipo,
    string? Motivo,
    string? Observacoes);

// RN06: o motivo é obrigatório.
public record CancelarConsultaRequest(string Motivo);

public record ConsultaResponse(
    int Id,
    DateTime DataHora,
    int DuracaoMinutos,
    TipoConsulta Tipo,
    StatusConsulta Status,
    string? Motivo,
    string? Observacoes,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    int TutorId,
    string TutorNome,
    string TutorTelefone,
    int VeterinarioId,
    string VeterinarioNome,
    DateTime DataCriacao,
    string AgendadoPorNome,
    DateTime? DataCancelamento,
    string? MotivoCancelamento,
    string? CanceladoPorNome,
    int? ProntuarioId)
{
    // Calculado aqui, e não no SQL: DataHora já vem marcada como UTC pelo conversor do contexto,
    // enquanto um valor calculado na consulta voltaria sem fuso (e o front-end erraria em 3 h).
    public DateTime Fim => DataHora.AddMinutes(DuracaoMinutos);
}
