using VetCareApi.DTOs.Comum;
using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Financeiro;

public record PrecoAtendimentoResponse(TipoConsulta TipoConsulta, decimal Valor);

public record SalvarPrecoRequest(decimal Valor);

public enum FiltroSituacaoCobranca
{
    EmAberto = 1,
    Quitadas = 2
}

// Busca pelo nome do responsável, do paciente ou pela descrição.
public class ListarCobrancasQuery : FiltroPaginado
{
    public FiltroSituacaoCobranca? Situacao { get; set; }
    public int? TutorId { get; set; }
}

public record ItemCobrancaRequest(string Descricao, decimal Quantidade, decimal ValorUnitario);

// Cobrança avulsa (ex.: venda no balcão), fora de um atendimento.
public record CriarCobrancaRequest(int TutorId, int? AnimalId, string Descricao,
    IReadOnlyList<ItemCobrancaRequest> Itens);

public record PagamentoRequest(decimal Valor, FormaPagamento Forma);

// RN17
public record DescontoRequest(decimal Valor, string Motivo);

public record ItemCobrancaResponse(int Id, string Descricao, decimal Quantidade, decimal ValorUnitario)
{
    public decimal Subtotal => Quantidade * ValorUnitario;
}

public record PagamentoResponse(int Id, decimal Valor, FormaPagamento Forma, DateTime Data, string RegistradoPorNome);

public record CobrancaResumoResponse(
    int Id,
    string Descricao,
    int TutorId,
    string TutorNome,
    string? AnimalNome,
    DateTime DataCriacao,
    decimal Bruto,
    decimal Desconto,
    decimal Pago)
{
    public decimal Total => Bruto - Desconto;
    public decimal Saldo => Total - Pago;
    public bool Quitada => Saldo <= 0;
}

public record CobrancaResponse(
    int Id,
    string Descricao,
    int TutorId,
    string TutorNome,
    string TutorCpf,
    int? AnimalId,
    string? AnimalNome,
    int? ProntuarioId,
    DateTime DataCriacao,
    decimal Desconto,
    string? MotivoDesconto,
    string? DescontoConcedidoPorNome,
    IReadOnlyList<ItemCobrancaResponse> Itens,
    IReadOnlyList<PagamentoResponse> Pagamentos)
{
    public decimal Bruto => Itens.Sum(i => i.Subtotal);
    public decimal Total => Bruto - Desconto;
    public decimal Pago => Pagamentos.Sum(p => p.Valor);
    public decimal Saldo => Total - Pago;
    public bool Quitada => Saldo <= 0;
}

public record IndicadoresFinanceiroResponse(int CobrancasEmAberto, decimal SaldoEmAberto, decimal RecebidoHoje,
    decimal RecebidoMes);
