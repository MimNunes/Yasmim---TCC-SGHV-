namespace VetCareApi.Models;

// Receituário veterinário digital (classe Receituário do diagrama). RF06.
// Emitido durante o atendimento (diagrama: Prontuário 1:N Receituário). Depois de emitido não é alterado:
// uma correção é um novo receituário, como num documento assinado.
public class Receituario
{
    public int Id { get; set; }

    public int ProntuarioId { get; set; }
    public Prontuario Prontuario { get; set; } = null!;

    // Veterinário que assina a receita (RN07, mesmo critério do prontuário).
    public int VeterinarioId { get; set; }
    public Funcionario Veterinario { get; set; } = null!;

    public DateTime DataEmissao { get; set; }
    public string? Orientacoes { get; set; } // orientações gerais ao responsável

    public List<ItemReceituario> Itens { get; set; } = [];
}

// Medicamento prescrito com a posologia (RF06). Fora do diagrama.
// Do estoque e dispensado pela clínica: gera a baixa (RN13), só de lotes dentro da validade (RN14).
// Sem item do estoque: medicamento para o responsável adquirir (nome livre, sem baixa).
public class ItemReceituario
{
    public int Id { get; set; }
    public int ReceituarioId { get; set; }
    public Receituario Receituario { get; set; } = null!;

    public int Ordem { get; set; }
    public int? ItemEstoqueId { get; set; }
    public ItemEstoque? ItemEstoque { get; set; }

    // Nome como impresso na receita (cópia do estoque no momento da emissão, ou texto livre).
    public string Medicamento { get; set; } = string.Empty;
    public string Posologia { get; set; } = string.Empty;

    // Quantidade entregue pela clínica, baixada do estoque. Nula = não dispensado.
    public decimal? QuantidadeDispensada { get; set; }
}
