namespace VetCareApi.DTOs.Painel;

// Indicadores da tela inicial (protótipo): consultas do dia, pacientes ativos e internações em andamento (RF05).
public record IndicadoresResponse(int ConsultasHoje, int PacientesAtivos, int ResponsaveisAtivos, int InternacoesAtivas);
