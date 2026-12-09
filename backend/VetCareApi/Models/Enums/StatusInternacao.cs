namespace VetCareApi.Models.Enums;

// "status do tratamento" (RF05). A alta não é um status: é a data de saída preenchida (RN11).
public enum StatusInternacao
{
    EmObservacao = 1,
    EmTratamento = 2,
    Estavel = 3,
    Grave = 4
}
