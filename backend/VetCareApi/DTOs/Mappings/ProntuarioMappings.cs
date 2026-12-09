using System.Linq.Expressions;
using VetCareApi.DTOs.Prontuarios;
using VetCareApi.Models;

namespace VetCareApi.DTOs.Mappings;

public static class ProntuarioMappings
{
    public static readonly Expression<Func<Prontuario, ProntuarioResumoResponse>> ParaResumo = p =>
        new ProntuarioResumoResponse(
            p.Id,
            p.ConsultaId,
            p.Consulta.DataHora,
            p.Consulta.Tipo,
            p.Veterinario.Usuario.Nome,
            p.DataAbertura,
            p.DataEncerramento,
            p.Diagnostico,
            p.Aditamentos.Count);

    public static readonly Expression<Func<Prontuario, ProntuarioResponse>> ParaResponse = p =>
        new ProntuarioResponse(
            p.Id,
            p.ConsultaId,
            p.Consulta.DataHora,
            p.Consulta.Tipo,
            p.Consulta.Motivo,
            p.Consulta.AnimalId,
            p.Consulta.Animal.Nome,
            p.Consulta.Animal.Especie,
            p.Consulta.Animal.Raca,
            p.Consulta.Animal.DataNascimento,
            p.Consulta.Animal.Peso,
            p.Consulta.Animal.Alergias,
            p.Consulta.Animal.TutorId,
            p.Consulta.Animal.Tutor.Nome,
            p.Consulta.Animal.Tutor.Telefone,
            p.VeterinarioId,
            p.Veterinario.Usuario.Nome,
            p.Veterinario.Crmv,
            p.DataAbertura,
            p.DataEncerramento,
            p.Anamnese,
            p.Diagnostico,
            p.EvolucaoClinica,
            p.Tratamento,
            p.RetornoConsultaId,
            p.RetornoConsulta != null ? p.RetornoConsulta.DataHora : null,
            p.Aditamentos
                .OrderBy(a => a.DataRegistro)
                .Select(a => new AditamentoResponse(a.Id, a.Texto, a.DataRegistro, a.Veterinario.Usuario.Nome))
                .ToList());

    public static void AplicarEm(this SalvarProntuarioRequest r, Prontuario p) =>
        Aplicar(p, r.Anamnese, r.Diagnostico, r.EvolucaoClinica, r.Tratamento);

    public static void AplicarEm(this EncerrarProntuarioRequest r, Prontuario p) =>
        Aplicar(p, r.Anamnese, r.Diagnostico, r.EvolucaoClinica, r.Tratamento);

    private static void Aplicar(Prontuario p, string? anamnese, string? diagnostico, string? evolucao,
        string? tratamento)
    {
        p.Anamnese = Normalizar(anamnese);
        p.Diagnostico = Normalizar(diagnostico);
        p.EvolucaoClinica = Normalizar(evolucao);
        p.Tratamento = Normalizar(tratamento);
    }

    private static string? Normalizar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
