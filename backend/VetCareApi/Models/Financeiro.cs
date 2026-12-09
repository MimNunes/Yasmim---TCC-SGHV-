using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Preço do atendimento por tipo de consulta (RN15: "serviços e valores correspondentes"). Fora do diagrama.
public class PrecoAtendimento
{
    public int Id { get; set; }
    public TipoConsulta TipoConsulta { get; set; }
    public decimal Valor { get; set; }
}

// Cobrança ao tutor (RF08). Fora do diagrama. Nasce do encerramento do atendimento (RN15) ou é avulsa.
// Total, valor pago e saldo são calculados (itens − desconto − pagamentos), não persistidos.
public class Cobranca
{
    public int Id { get; set; }

    public int TutorId { get; set; }
    public Tutor Tutor { get; set; } = null!;
    public int? AnimalId { get; set; }
    public Animal? Animal { get; set; }

    // RN15: atendimento que gerou a cobrança (no máximo uma por prontuário).
    public int? ProntuarioId { get; set; }
    public Prontuario? Prontuario { get; set; }

    public string Descricao { get; set; } = string.Empty;
    public DateTime DataCriacao { get; set; }

    // RN17: só administrador concede; fica registrado quem concedeu e por quê.
    public decimal Desconto { get; set; }
    public string? MotivoDesconto { get; set; }
    public int? DescontoConcedidoPorId { get; set; }
    public Usuario? DescontoConcedidoPor { get; set; }

    public List<ItemCobranca> Itens { get; set; } = [];
    public List<Pagamento> Pagamentos { get; set; } = [];
}

public class ItemCobranca
{
    public int Id { get; set; }
    public int CobrancaId { get; set; }
    public Cobranca Cobranca { get; set; } = null!;

    public string Descricao { get; set; } = string.Empty;
    public decimal Quantidade { get; set; } = 1;
    public decimal ValorUnitario { get; set; }
    public DateTime DataInclusao { get; set; }
}

// RN16: cada parcela recebida, com a data. Nunca alterada nem excluída.
public class Pagamento
{
    public int Id { get; set; }
    public int CobrancaId { get; set; }
    public Cobranca Cobranca { get; set; } = null!;

    public decimal Valor { get; set; }
    public FormaPagamento Forma { get; set; }
    public DateTime Data { get; set; }
    public int RegistradoPorId { get; set; }
    public Usuario RegistradoPor { get; set; } = null!;
}
