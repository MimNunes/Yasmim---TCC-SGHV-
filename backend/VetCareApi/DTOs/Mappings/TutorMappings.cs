using System.Linq.Expressions;
using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.Tutores;
using VetCareApi.Models;
using VetCareApi.Utils;

namespace VetCareApi.DTOs.Mappings;

public static class TutorMappings
{
    // Expressão (e não método) para o EF traduzir em SQL: a listagem busca só as colunas necessárias.
    public static readonly Expression<Func<Tutor, TutorResumoResponse>> ParaResumo = t =>
        new TutorResumoResponse(t.Id, t.Nome, t.Cpf, t.Telefone, t.Email, t.Cidade, t.Uf, t.Ativo,
            t.Animais.Count(a => a.Ativo));

    public static TutorResponse ToResponse(this Tutor t) =>
        new(t.Id, t.Nome, t.Cpf, t.Telefone, t.Email, t.Cep, t.Logradouro, t.Numero, t.Complemento,
            t.Bairro, t.Cidade, t.Uf, t.Ativo, t.DataCriacao,
            [.. t.Animais.OrderBy(a => a.Nome).Select(a => new AnimalResumoResponse(
                a.Id, a.Nome, a.Especie, a.Raca, a.Sexo, a.DataNascimento, a.Ativo, t.Id, t.Nome))],
            t.UsuarioId is not null,
            t.DataAnonimizacao);

    public static Tutor ToEntity(this SalvarTutorRequest r, DateTime dataCriacao)
    {
        var tutor = new Tutor { DataCriacao = dataCriacao };
        r.AplicarEm(tutor);
        return tutor;
    }

    public static void AplicarEm(this SalvarTutorRequest r, Tutor t)
    {
        t.Nome = r.Nome.Trim();
        t.Cpf = Documentos.SomenteDigitos(r.Cpf);
        t.Telefone = Documentos.SomenteDigitos(r.Telefone);
        t.Email = Normalizar(r.Email)?.ToLowerInvariant();
        t.Cep = Normalizar(Documentos.SomenteDigitos(r.Cep));
        t.Logradouro = Normalizar(r.Logradouro);
        t.Numero = Normalizar(r.Numero);
        t.Complemento = Normalizar(r.Complemento);
        t.Bairro = Normalizar(r.Bairro);
        t.Cidade = Normalizar(r.Cidade);
        t.Uf = Normalizar(r.Uf)?.ToUpperInvariant();
    }

    private static string? Normalizar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
