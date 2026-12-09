using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Prontuarios;

// Histórico clínico de um paciente (RF04).
public class ListarProntuariosQuery
{
    public int AnimalId { get; set; }
}

// Abrir o atendimento a partir de uma consulta da agenda.
public record AbrirProntuarioRequest(int ConsultaId);

// Registro clínico, salvo quantas vezes for preciso enquanto o prontuário estiver aberto.
public record SalvarProntuarioRequest(
    string? Anamnese,
    string? Diagnostico,
    string? EvolucaoClinica,
    string? Tratamento);

// RN22: retorno opcional, agendado com o mesmo veterinário. Duração padrão de 30 min.
public record RetornoRequest(DateTime? DataHora, int? DuracaoMinutos, string? Motivo);

// Encerrar grava o registro final e o retorno na mesma operação.
public record EncerrarProntuarioRequest(
    string? Anamnese,
    string? Diagnostico,
    string? EvolucaoClinica,
    string? Tratamento,
    RetornoRequest? Retorno);

// RN08
public record AditamentoRequest(string Texto);

public record AditamentoResponse(int Id, string Texto, DateTime DataRegistro, string VeterinarioNome);

public record ProntuarioResumoResponse(
    int Id,
    int ConsultaId,
    DateTime ConsultaDataHora,
    TipoConsulta TipoConsulta,
    string VeterinarioNome,
    DateTime DataAbertura,
    DateTime? DataEncerramento,
    string? Diagnostico,
    int QuantidadeAditamentos)
{
    public bool Encerrado => DataEncerramento is not null;
}

public record ProntuarioResponse(
    int Id,
    int ConsultaId,
    DateTime ConsultaDataHora,
    TipoConsulta TipoConsulta,
    string? MotivoConsulta,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    string? AnimalRaca,
    DateOnly AnimalDataNascimento,
    decimal? AnimalPeso,
    string? AnimalAlergias,
    int TutorId,
    string TutorNome,
    string TutorTelefone,
    int VeterinarioId,
    string VeterinarioNome,
    string? VeterinarioCrmv,
    DateTime DataAbertura,
    DateTime? DataEncerramento,
    string? Anamnese,
    string? Diagnostico,
    string? EvolucaoClinica,
    string? Tratamento,
    int? RetornoConsultaId,
    DateTime? RetornoDataHora,
    IReadOnlyList<AditamentoResponse> Aditamentos)
{
    public bool Encerrado => DataEncerramento is not null;
}
