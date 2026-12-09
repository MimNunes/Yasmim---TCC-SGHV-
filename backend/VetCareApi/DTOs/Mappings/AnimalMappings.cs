using System.Linq.Expressions;
using VetCareApi.DTOs.Animais;
using VetCareApi.Models;

namespace VetCareApi.DTOs.Mappings;

public static class AnimalMappings
{
    public static readonly Expression<Func<Animal, AnimalResumoResponse>> ParaResumo = a =>
        new AnimalResumoResponse(a.Id, a.Nome, a.Especie, a.Raca, a.Sexo, a.DataNascimento, a.Ativo,
            a.TutorId, a.Tutor.Nome);

    // Exige Tutor carregado.
    public static AnimalResponse ToResponse(this Animal a) =>
        new(a.Id, a.Nome, a.Especie, a.Raca, a.Sexo, a.DataNascimento, a.Peso, a.Microchip, a.Alergias,
            a.ObservacoesClinicas, a.Ativo, a.DataCriacao, a.TutorId, a.Tutor.Nome, a.Tutor.Telefone);

    public static Animal ToEntity(this SalvarAnimalRequest r, DateTime dataCriacao)
    {
        var animal = new Animal { DataCriacao = dataCriacao };
        r.AplicarEm(animal);
        return animal;
    }

    // Sexo e DataNascimento chegam aqui já validados como presentes (RN03).
    public static void AplicarEm(this SalvarAnimalRequest r, Animal a)
    {
        a.TutorId = r.TutorId;
        a.Nome = r.Nome.Trim();
        a.Especie = r.Especie.Trim();
        a.Raca = Normalizar(r.Raca);
        a.Sexo = r.Sexo!.Value;
        a.DataNascimento = r.DataNascimento!.Value;
        a.Peso = r.Peso;
        a.Microchip = Normalizar(r.Microchip)?.ToUpperInvariant();
        a.Alergias = Normalizar(r.Alergias);
        a.ObservacoesClinicas = Normalizar(r.ObservacoesClinicas);
    }

    private static string? Normalizar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
