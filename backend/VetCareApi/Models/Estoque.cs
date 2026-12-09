using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Medicamento ou insumo controlado no estoque (RF07). Fora do diagrama de classes.
// O saldo não é persistido no item: é a soma dos lotes, que guardam a validade (RN14).
public class ItemEstoque
{
    public int Id { get; set; }

    public string Nome { get; set; } = string.Empty;
    public TipoItemEstoque Tipo { get; set; }
    public string? PrincipioAtivo { get; set; }
    public string? Concentracao { get; set; } // ex.: "250 mg", "10 mg/mL"
    public string Unidade { get; set; } = string.Empty; // unidade de contagem: comprimido, mL, frasco…

    // RN12: alerta quando o saldo disponível atinge ou fica abaixo deste valor.
    public decimal EstoqueMinimo { get; set; }
    public string? Observacoes { get; set; }

    public bool Ativo { get; set; } = true;
    public DateTime DataCriacao { get; set; }

    public List<LoteEstoque> Lotes { get; set; } = [];
}

// Lote com validade e saldo próprios: a validade é do lote, não do medicamento.
public class LoteEstoque
{
    public int Id { get; set; }

    public int ItemId { get; set; }
    public ItemEstoque Item { get; set; } = null!;

    public string Numero { get; set; } = string.Empty;
    public DateOnly Validade { get; set; }
    public decimal Quantidade { get; set; } // saldo atual
    public DateTime DataEntrada { get; set; }

    public bool VencidoEm(DateOnly hoje) => Validade < hoje;
}

// Registro de toda entrada e saída (RF07). Nunca é alterado nem excluído: correções são ajustes.
public class MovimentacaoEstoque
{
    public int Id { get; set; }

    public int ItemId { get; set; }
    public ItemEstoque Item { get; set; } = null!;
    public int LoteId { get; set; }
    public LoteEstoque Lote { get; set; } = null!;

    public TipoMovimentacao Tipo { get; set; }
    public MotivoMovimentacao Motivo { get; set; }
    public decimal Quantidade { get; set; } // sempre positiva; o sentido vem do Tipo
    public string? Observacao { get; set; }

    public DateTime Data { get; set; }
    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;

    // RN13: saída gerada pela prescrição, ligada à receita que a originou.
    public int? ReceituarioId { get; set; }
    public Receituario? Receituario { get; set; }
}
