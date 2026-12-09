using System.Linq.Expressions;
using VetCareApi.DTOs.Exames;
using VetCareApi.Models;
using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Mappings;

public static class ExameMappings
{
    // "Alterado" (protótipo): exame concluído com algum parâmetro fora da referência.
    public static readonly Expression<Func<Exame, bool>> EhAlterado = e =>
        e.Status == StatusExame.Concluido && e.Parametros.Any(p => p.Situacao != SituacaoParametro.Normal);

    public static readonly Expression<Func<Exame, ExameResumoResponse>> ParaResumo = e =>
        new ExameResumoResponse(
            e.Id,
            e.Tipo,
            e.Categoria,
            e.Prioridade,
            e.Status,
            e.Status == StatusExame.Concluido && e.Parametros.Any(p => p.Situacao != SituacaoParametro.Normal),
            e.AnimalId,
            e.Animal.Nome,
            e.Animal.Especie,
            e.Animal.Raca,
            e.VeterinarioSolicitante.Usuario.Nome,
            e.DataSolicitacao,
            e.DataResultado);

    public static readonly Expression<Func<Exame, ExameResponse>> ParaResponse = e =>
        new ExameResponse(
            e.Id,
            e.Tipo,
            e.Categoria,
            e.Prioridade,
            e.Status,
            e.Status == StatusExame.Concluido && e.Parametros.Any(p => p.Situacao != SituacaoParametro.Normal),
            e.AnimalId,
            e.Animal.Nome,
            e.Animal.Especie,
            e.Animal.Raca,
            e.Animal.DataNascimento,
            e.Animal.Alergias,
            e.Animal.TutorId,
            e.Animal.Tutor.Nome,
            e.ProntuarioId,
            e.VeterinarioSolicitanteId,
            e.VeterinarioSolicitante.Usuario.Nome,
            e.VeterinarioSolicitante.Crmv,
            e.HipoteseDiagnostica,
            e.ObservacoesLaboratorio,
            e.DataSolicitacao,
            e.PrevisaoResultado,
            e.DataResultado,
            e.ResultadoRegistradoPor != null ? e.ResultadoRegistradoPor.Nome : null,
            e.Laudo,
            e.Parametros
                .OrderBy(p => p.Ordem)
                .Select(p => new ParametroExameResponse(p.Id, p.Nome, p.Resultado, p.Referencia, p.Situacao))
                .ToList(),
            e.Arquivos
                .OrderBy(a => a.DataEnvio)
                .Select(a => new ArquivoExameResponse(a.Id, a.NomeOriginal, a.TipoConteudo, a.TamanhoBytes,
                    a.DataEnvio, a.EnviadoPor.Nome))
                .ToList(),
            e.Interpretacao,
            e.DataInterpretacao,
            e.InterpretadoPor != null ? e.InterpretadoPor.Usuario.Nome : null,
            e.DataCancelamento,
            e.MotivoCancelamento,
            e.CanceladoPor != null ? e.CanceladoPor.Nome : null);

    public static Exame ToEntity(this SolicitarExameRequest r) => new()
    {
        AnimalId = r.AnimalId,
        ProntuarioId = r.ProntuarioId,
        Tipo = r.Tipo.Trim(),
        Categoria = r.Categoria,
        Prioridade = r.Prioridade,
        HipoteseDiagnostica = Normalizar(r.HipoteseDiagnostica),
        ObservacoesLaboratorio = Normalizar(r.ObservacoesLaboratorio)
    };

    public static List<ParametroExame> ToEntities(this IReadOnlyList<ParametroExameRequest>? parametros) =>
        (parametros ?? [])
        .Select((p, i) => new ParametroExame
        {
            Ordem = i,
            Nome = p.Nome.Trim(),
            Resultado = p.Resultado.Trim(),
            Referencia = Normalizar(p.Referencia),
            Situacao = p.Situacao
        })
        .ToList();

    public static string? Normalizar(string? valor) => string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
