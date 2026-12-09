using System.Linq.Expressions;
using VetCareApi.DTOs.Estoque;
using VetCareApi.Models;

namespace VetCareApi.DTOs.Mappings;

public static class EstoqueMappings
{
    // Dias de antecedência do alerta de validade (RF07). Mesmo prazo da RN21 (vacinas a vencer).
    public const int DiasAlertaValidade = 30;

    // Saldo e alertas calculados no SQL a partir dos lotes, com "hoje" no horário de Brasília.
    public static Expression<Func<ItemEstoque, ItemEstoqueResumoResponse>> ParaResumo(DateOnly hoje)
    {
        var limite = hoje.AddDays(DiasAlertaValidade);
        return i => new ItemEstoqueResumoResponse(
            i.Id,
            i.Nome,
            i.Tipo,
            i.PrincipioAtivo,
            i.Concentracao,
            i.Unidade,
            i.EstoqueMinimo,
            i.Lotes.Where(l => l.Validade >= hoje).Sum(l => (decimal?)l.Quantidade) ?? 0,
            i.Lotes.Where(l => l.Validade < hoje).Sum(l => (decimal?)l.Quantidade) ?? 0,
            i.Lotes.Where(l => l.Quantidade > 0 && l.Validade >= hoje).Min(l => (DateOnly?)l.Validade),
            i.Lotes.Count(l => l.Quantidade > 0 && l.Validade >= hoje && l.Validade <= limite),
            i.Ativo);
    }

    public static Expression<Func<ItemEstoque, ItemEstoqueResponse>> ParaResponse(DateOnly hoje) => i =>
        new ItemEstoqueResponse(
            i.Id,
            i.Nome,
            i.Tipo,
            i.PrincipioAtivo,
            i.Concentracao,
            i.Unidade,
            i.EstoqueMinimo,
            i.Observacoes,
            i.Ativo,
            i.DataCriacao,
            i.Lotes.Where(l => l.Validade >= hoje).Sum(l => (decimal?)l.Quantidade) ?? 0,
            i.Lotes.Where(l => l.Validade < hoje).Sum(l => (decimal?)l.Quantidade) ?? 0,
            // Só lotes com saldo, do que vence primeiro ao último (ordem de uso).
            i.Lotes
                .Where(l => l.Quantidade > 0)
                .OrderBy(l => l.Validade)
                .Select(l => new LoteEstoqueResponse(l.Id, l.Numero, l.Validade, l.Quantidade, l.DataEntrada))
                .ToList());

    public static readonly Expression<Func<MovimentacaoEstoque, MovimentacaoResponse>> ParaMovimentacao = m =>
        new MovimentacaoResponse(
            m.Id,
            m.Tipo,
            m.Motivo,
            m.Quantidade,
            m.Lote.Numero,
            m.Lote.Validade,
            m.Observacao,
            m.Data,
            m.Usuario.Nome);

    public static ItemEstoque ToEntity(this SalvarItemEstoqueRequest r, DateTime agora)
    {
        var item = new ItemEstoque { DataCriacao = agora };
        r.AplicarEm(item);
        return item;
    }

    public static void AplicarEm(this SalvarItemEstoqueRequest r, ItemEstoque item)
    {
        item.Nome = r.Nome.Trim();
        item.Tipo = r.Tipo;
        item.PrincipioAtivo = Normalizar(r.PrincipioAtivo);
        item.Concentracao = Normalizar(r.Concentracao);
        item.Unidade = r.Unidade.Trim();
        item.EstoqueMinimo = r.EstoqueMinimo;
        item.Observacoes = Normalizar(r.Observacoes);
    }

    public static string? Normalizar(string? valor) => string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
