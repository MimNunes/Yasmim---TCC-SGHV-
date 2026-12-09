using VetCareApi.DTOs.Comum;
using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Animais;

public class ListarAnimaisQuery : FiltroPaginado
{
    public int? TutorId { get; set; }
}

public record SalvarAnimalRequest(
    int TutorId,
    string Nome,
    string Especie,
    string? Raca,
    SexoAnimal? Sexo,
    DateOnly? DataNascimento,
    decimal? Peso,
    string? Microchip,
    string? Alergias,
    string? ObservacoesClinicas);

public record AnimalResumoResponse(
    int Id,
    string Nome,
    string Especie,
    string? Raca,
    SexoAnimal Sexo,
    DateOnly DataNascimento,
    bool Ativo,
    int TutorId,
    string TutorNome);

public record AnimalResponse(
    int Id,
    string Nome,
    string Especie,
    string? Raca,
    SexoAnimal Sexo,
    DateOnly DataNascimento,
    decimal? Peso,
    string? Microchip,
    string? Alergias,
    string? ObservacoesClinicas,
    bool Ativo,
    DateTime DataCriacao,
    int TutorId,
    string TutorNome,
    string TutorTelefone);
