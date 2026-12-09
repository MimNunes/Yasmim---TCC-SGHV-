using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Internacoes;

public record SalvarLeitoRequest(string Identificacao);

// Leito com a ocupação derivada da internação ativa (RN10).
public record LeitoResponse(
    int Id,
    string Identificacao,
    bool Ativo,
    int? InternacaoId,
    int? AnimalId,
    string? AnimalNome,
    StatusInternacao? Status)
{
    public bool Ocupado => InternacaoId is not null;
}

public class ListarInternacoesQuery
{
    public bool? Ativas { get; set; }
    public int? AnimalId { get; set; }
}

public record InternarRequest(int AnimalId, int LeitoId, string Motivo, StatusInternacao Status);

public record AlterarStatusInternacaoRequest(StatusInternacao Status);

// RN11: a data de saída é a do registro; o veterinário que assina é o usuário logado.
public record AltaRequest(string ResumoAlta);

public record InternacaoResponse(
    int Id,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    string? AnimalAlergias,
    int TutorId,
    string TutorNome,
    string TutorTelefone,
    int LeitoId,
    string LeitoIdentificacao,
    string VeterinarioNome,
    DateTime DataEntrada,
    string Motivo,
    StatusInternacao Status,
    DateTime? DataSaida,
    string? VeterinarioAltaNome,
    string? VeterinarioAltaCrmv,
    string? ResumoAlta)
{
    public bool Ativa => DataSaida is null;
}
