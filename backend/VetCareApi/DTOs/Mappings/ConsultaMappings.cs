using System.Linq.Expressions;
using VetCareApi.DTOs.Consultas;
using VetCareApi.Models;
using VetCareApi.Utils;

namespace VetCareApi.DTOs.Mappings;

public static class ConsultaMappings
{
    // Expressão traduzida em SQL: a agenda carrega só as colunas exibidas, com os nomes já resolvidos.
    public static readonly Expression<Func<Consulta, ConsultaResponse>> ParaResponse = c =>
        new ConsultaResponse(
            c.Id,
            c.DataHora,
            c.DuracaoMinutos,
            c.Tipo,
            c.Status,
            c.Motivo,
            c.Observacoes,
            c.AnimalId,
            c.Animal.Nome,
            c.Animal.Especie,
            c.Animal.TutorId,
            c.Animal.Tutor.Nome,
            c.Animal.Tutor.Telefone,
            c.VeterinarioId,
            c.Veterinario.Usuario.Nome,
            c.DataCriacao,
            c.AgendadoPor.Nome,
            c.DataCancelamento,
            c.MotivoCancelamento,
            c.CanceladoPor != null ? c.CanceladoPor.Nome : null,
            c.Prontuario != null ? c.Prontuario.Id : null);

    public static Consulta ToEntity(this SalvarConsultaRequest r, int agendadoPorId, DateTime dataCriacao)
    {
        var consulta = new Consulta { AgendadoPorId = agendadoPorId, DataCriacao = dataCriacao };
        r.AplicarEm(consulta);
        return consulta;
    }

    // DataHora e Tipo chegam aqui já validados como presentes.
    public static void AplicarEm(this SalvarConsultaRequest r, Consulta c)
    {
        c.AnimalId = r.AnimalId;
        c.VeterinarioId = r.VeterinarioId;
        c.DataHora = Fuso.ParaUtc(r.DataHora!.Value);
        c.DuracaoMinutos = r.DuracaoMinutos ?? Consulta.DuracaoPadraoMinutos;
        c.Tipo = r.Tipo!.Value;
        c.Motivo = Normalizar(r.Motivo);
        c.Observacoes = Normalizar(r.Observacoes);
    }

    private static string? Normalizar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
