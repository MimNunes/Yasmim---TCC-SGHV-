namespace VetCareApi.Models.Enums;

// RF07: "medicamentos e insumos".
public enum TipoItemEstoque
{
    Medicamento = 1,
    Insumo = 2
}

public enum TipoMovimentacao
{
    Entrada = 1,
    Saida = 2
}

public enum MotivoMovimentacao
{
    // Entradas
    Compra = 1,
    Doacao = 2,
    Devolucao = 3,

    // Saídas
    UsoInterno = 10,
    Perda = 11,
    Vencimento = 12,
    Prescricao = 13, // RN13: baixa automática pelo receituário (RF06), nunca registrada à mão

    // Correção de contagem (entrada ou saída)
    Ajuste = 20
}
