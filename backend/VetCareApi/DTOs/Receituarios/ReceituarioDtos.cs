using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Receituarios;

// Receituários de um atendimento ou de um paciente (mais recente primeiro).
public class ListarReceituariosQuery
{
    public int? ProntuarioId { get; set; }
    public int? AnimalId { get; set; }
}

// Com ItemEstoqueId: medicamento do estoque (o nome vem dele). Sem: nome livre, para o responsável adquirir.
// QuantidadeDispensada só para item do estoque: a clínica entrega e o estoque baixa (RN13).
public record ItemReceituarioRequest(
    int? ItemEstoqueId,
    string? Medicamento,
    string Posologia,
    decimal? QuantidadeDispensada);

public record EmitirReceituarioRequest(
    int ProntuarioId,
    string? Orientacoes,
    IReadOnlyList<ItemReceituarioRequest> Itens);

public record ItemReceituarioResponse(
    int Id,
    int? ItemEstoqueId,
    string Medicamento,
    string Posologia,
    decimal? QuantidadeDispensada,
    string? Unidade);

public record ReceituarioResumoResponse(
    int Id,
    int ProntuarioId,
    DateTime DataEmissao,
    string VeterinarioNome,
    IReadOnlyList<string> Medicamentos);

// Tudo o que vai impresso na receita (RF06: dados do animal, medicamentos e posologia).
public record ReceituarioResponse(
    int Id,
    int ProntuarioId,
    DateTime DataEmissao,
    string? Orientacoes,
    int VeterinarioId,
    string VeterinarioNome,
    string? VeterinarioCrmv,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    string? AnimalRaca,
    SexoAnimal AnimalSexo,
    DateOnly AnimalDataNascimento,
    decimal? AnimalPeso,
    string? AnimalAlergias,
    int TutorId,
    string TutorNome,
    // Endereço do responsável, exigido na receita veterinária.
    string? TutorLogradouro,
    string? TutorNumero,
    string? TutorBairro,
    string? TutorCidade,
    string? TutorUf,
    IReadOnlyList<ItemReceituarioResponse> Itens);
