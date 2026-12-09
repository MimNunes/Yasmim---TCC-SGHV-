using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Financeiro;

namespace VetCareApi.Validators.Financeiro;

internal static class RegrasDinheiro
{
    // Duas casas decimais, como no banco (decimal(12,2)).
    public static IRuleBuilderOptions<T, decimal> Dinheiro<T>(this IRuleBuilder<T, decimal> regra) =>
        regra
            .LessThan(10_000_000).WithMessage("Valor muito alto.")
            .Must(v => decimal.Round(v, 2) == v).WithMessage("Use no máximo duas casas decimais.");
}

public class SalvarPrecoRequestValidator : AbstractValidator<SalvarPrecoRequest>
{
    public SalvarPrecoRequestValidator()
    {
        RuleFor(r => r.Valor).GreaterThanOrEqualTo(0).WithMessage("O valor não pode ser negativo.").Dinheiro();
    }
}

public class ListarCobrancasQueryValidator : AbstractValidator<ListarCobrancasQuery>
{
    public ListarCobrancasQueryValidator()
    {
        RuleFor(q => q.Pagina).GreaterThan(0);
        RuleFor(q => q.TamanhoPagina).InclusiveBetween(1, 100);
        RuleFor(q => q.Situacao).IsInEnum();
    }
}

public class ItemCobrancaRequestValidator : AbstractValidator<ItemCobrancaRequest>
{
    public ItemCobrancaRequestValidator()
    {
        RuleFor(i => i.Descricao)
            .NotEmpty().WithMessage("Descreva o item.")
            .MaximumLength(ItemCobrancaConfiguration.TamanhoDescricao);
        RuleFor(i => i.Quantidade)
            .GreaterThan(0).WithMessage("Informe uma quantidade maior que zero.")
            .LessThan(100_000)
            .Must(q => decimal.Round(q, 2) == q).WithMessage("Use no máximo duas casas decimais.");
        RuleFor(i => i.ValorUnitario).GreaterThanOrEqualTo(0).WithMessage("O valor não pode ser negativo.").Dinheiro();
    }
}

public class CriarCobrancaRequestValidator : AbstractValidator<CriarCobrancaRequest>
{
    public CriarCobrancaRequestValidator()
    {
        RuleFor(r => r.TutorId).GreaterThan(0).WithMessage("Selecione o responsável.");
        RuleFor(r => r.Descricao)
            .NotEmpty().WithMessage("Descreva a cobrança.")
            .MaximumLength(CobrancaConfiguration.TamanhoDescricao);
        RuleFor(r => r.Itens).NotEmpty().WithMessage("Inclua ao menos um item.");
        RuleForEach(r => r.Itens).SetValidator(new ItemCobrancaRequestValidator());
    }
}

public class PagamentoRequestValidator : AbstractValidator<PagamentoRequest>
{
    public PagamentoRequestValidator()
    {
        RuleFor(r => r.Valor).GreaterThan(0).WithMessage("Informe um valor maior que zero.").Dinheiro();
        RuleFor(r => r.Forma).IsInEnum().WithMessage("Forma de pagamento inválida.");
    }
}

public class DescontoRequestValidator : AbstractValidator<DescontoRequest>
{
    public DescontoRequestValidator()
    {
        RuleFor(r => r.Valor).GreaterThanOrEqualTo(0).WithMessage("O desconto não pode ser negativo.").Dinheiro();
        RuleFor(r => r.Motivo)
            .NotEmpty().WithMessage("Informe o motivo do desconto.")
            .MaximumLength(CobrancaConfiguration.TamanhoMotivoDesconto);
    }
}
