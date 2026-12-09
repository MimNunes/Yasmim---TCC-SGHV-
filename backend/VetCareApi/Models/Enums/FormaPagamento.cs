namespace VetCareApi.Models.Enums;

// Só registro: o sistema não processa pagamentos (sem integração com operadoras na versão implementada).
public enum FormaPagamento
{
    Dinheiro = 1,
    Pix = 2,
    CartaoDebito = 3,
    CartaoCredito = 4
}
