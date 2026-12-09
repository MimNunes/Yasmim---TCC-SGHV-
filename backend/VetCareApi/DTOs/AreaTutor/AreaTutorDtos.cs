using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.AreaTutor;

// Atendimento encerrado, como o tutor o vê no histórico do animal: data, veterinário, diagnóstico e tratamento.
// Anamnese, evolução clínica e aditamentos são anotações da equipe e ficam fora da área do tutor.
public record AtendimentoTutorResponse(
    int ProntuarioId,
    DateTime DataHora,
    TipoConsulta Tipo,
    string VeterinarioNome,
    DateTime DataEncerramento,
    string? Diagnostico,
    string? Tratamento,
    DateTime? RetornoDataHora);
