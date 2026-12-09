using VetCareApi.DTOs.Comum;
using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Estoque;

// Alertas do RF07: estoque mínimo (RN12) e validade.
public enum FiltroAlertaEstoque
{
    AbaixoDoMinimo = 1,
    Vencendo = 2,
    Vencidos = 3
}

// Busca por nome ou princípio ativo.
public class ListarItensEstoqueQuery : FiltroPaginado
{
    public TipoItemEstoque? Tipo { get; set; }
    public FiltroAlertaEstoque? Alerta { get; set; }
}

public class ListarMovimentacoesQuery
{
    public int Pagina { get; set; } = 1;
    public int TamanhoPagina { get; set; } = 20;
}

public record SalvarItemEstoqueRequest(
    string Nome,
    TipoItemEstoque Tipo,
    string? PrincipioAtivo,
    string? Concentracao,
    string Unidade,
    decimal EstoqueMinimo,
    string? Observacoes);

// Entrada num lote novo ou já existente (mesmo número e mesma validade).
public record EntradaEstoqueRequest(
    string Lote,
    DateOnly? Validade,
    decimal Quantidade,
    MotivoMovimentacao Motivo,
    string? Observacao);

// Sem lote: baixa do lote que vence primeiro (FEFO), podendo usar mais de um.
public record SaidaEstoqueRequest(
    int? LoteId,
    decimal Quantidade,
    MotivoMovimentacao Motivo,
    string? Observacao);

public record ItemEstoqueResumoResponse(
    int Id,
    string Nome,
    TipoItemEstoque Tipo,
    string? PrincipioAtivo,
    string? Concentracao,
    string Unidade,
    decimal EstoqueMinimo,
    decimal Disponivel,
    decimal Vencido,
    DateOnly? ProximaValidade,
    int LotesVencendo,
    bool Ativo)
{
    // RN12: "atingir ou ficar abaixo" do mínimo.
    public bool AbaixoDoMinimo => Disponivel <= EstoqueMinimo;
}

public record LoteEstoqueResponse(int Id, string Numero, DateOnly Validade, decimal Quantidade, DateTime DataEntrada);

public record ItemEstoqueResponse(
    int Id,
    string Nome,
    TipoItemEstoque Tipo,
    string? PrincipioAtivo,
    string? Concentracao,
    string Unidade,
    decimal EstoqueMinimo,
    string? Observacoes,
    bool Ativo,
    DateTime DataCriacao,
    decimal Disponivel,
    decimal Vencido,
    IReadOnlyList<LoteEstoqueResponse> Lotes)
{
    public bool AbaixoDoMinimo => Disponivel <= EstoqueMinimo;
}

public record MovimentacaoResponse(
    int Id,
    TipoMovimentacao Tipo,
    MotivoMovimentacao Motivo,
    decimal Quantidade,
    string LoteNumero,
    DateOnly LoteValidade,
    string? Observacao,
    DateTime Data,
    string UsuarioNome);

public record IndicadoresEstoqueResponse(int ItensAtivos, int AbaixoDoMinimo, int LotesVencendo, int LotesVencidos)
{
    public int TotalAlertas => AbaixoDoMinimo + LotesVencendo + LotesVencidos;
}
