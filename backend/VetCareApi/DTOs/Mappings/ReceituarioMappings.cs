using System.Linq.Expressions;
using VetCareApi.DTOs.Receituarios;
using VetCareApi.Models;

namespace VetCareApi.DTOs.Mappings;

public static class ReceituarioMappings
{
    public static readonly Expression<Func<Receituario, ReceituarioResumoResponse>> ParaResumo = r =>
        new ReceituarioResumoResponse(
            r.Id,
            r.ProntuarioId,
            r.DataEmissao,
            r.Veterinario.Usuario.Nome,
            r.Itens.OrderBy(i => i.Ordem).Select(i => i.Medicamento).ToList());

    public static readonly Expression<Func<Receituario, ReceituarioResponse>> ParaResponse = r =>
        new ReceituarioResponse(
            r.Id,
            r.ProntuarioId,
            r.DataEmissao,
            r.Orientacoes,
            r.VeterinarioId,
            r.Veterinario.Usuario.Nome,
            r.Veterinario.Crmv,
            r.Prontuario.Consulta.AnimalId,
            r.Prontuario.Consulta.Animal.Nome,
            r.Prontuario.Consulta.Animal.Especie,
            r.Prontuario.Consulta.Animal.Raca,
            r.Prontuario.Consulta.Animal.Sexo,
            r.Prontuario.Consulta.Animal.DataNascimento,
            r.Prontuario.Consulta.Animal.Peso,
            r.Prontuario.Consulta.Animal.Alergias,
            r.Prontuario.Consulta.Animal.TutorId,
            r.Prontuario.Consulta.Animal.Tutor.Nome,
            r.Prontuario.Consulta.Animal.Tutor.Logradouro,
            r.Prontuario.Consulta.Animal.Tutor.Numero,
            r.Prontuario.Consulta.Animal.Tutor.Bairro,
            r.Prontuario.Consulta.Animal.Tutor.Cidade,
            r.Prontuario.Consulta.Animal.Tutor.Uf,
            r.Itens
                .OrderBy(i => i.Ordem)
                .Select(i => new ItemReceituarioResponse(
                    i.Id,
                    i.ItemEstoqueId,
                    i.Medicamento,
                    i.Posologia,
                    i.QuantidadeDispensada,
                    i.ItemEstoque != null ? i.ItemEstoque.Unidade : null))
                .ToList());
}
