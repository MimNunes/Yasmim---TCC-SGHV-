using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Estoque;
using VetCareApi.Services;

namespace VetCareApi.Validators.Estoque;

public class ListarItensEstoqueQueryValidator : AbstractValidator<ListarItensEstoqueQuery>
{
    public ListarItensEstoqueQueryValidator()
    {
        RuleFor(q => q.Pagina).GreaterThan(0);
        RuleFor(q => q.TamanhoPagina).InclusiveBetween(1, 100);
        RuleFor(q => q.Tipo).IsInEnum();
        RuleFor(q => q.Alerta).IsInEnum();
    }
}

public class ListarMovimentacoesQueryValidator : AbstractValidator<ListarMovimentacoesQuery>
{
    public ListarMovimentacoesQueryValidator()
    {
        RuleFor(q => q.Pagina).GreaterThan(0);
        RuleFor(q => q.TamanhoPagina).InclusiveBetween(1, 100);
    }
}

public class SalvarItemEstoqueRequestValidator : AbstractValidator<SalvarItemEstoqueRequest>
{
    public SalvarItemEstoqueRequestValidator()
    {
        RuleFor(r => r.Nome)
            .NotEmpty().WithMessage("Informe o nome do item.")
            .MaximumLength(ItemEstoqueConfiguration.TamanhoNome);
        RuleFor(r => r.Tipo).IsInEnum().WithMessage("Informe se é medicamento ou insumo.");
        RuleFor(r => r.PrincipioAtivo).MaximumLength(ItemEstoqueConfiguration.TamanhoPrincipioAtivo);
        RuleFor(r => r.Concentracao).MaximumLength(ItemEstoqueConfiguration.TamanhoConcentracao);
        RuleFor(r => r.Unidade)
            .NotEmpty().WithMessage("Informe a unidade de contagem (ex.: comprimido, mL, frasco).")
            .MaximumLength(ItemEstoqueConfiguration.TamanhoUnidade);
        RuleFor(r => r.EstoqueMinimo)
            .GreaterThanOrEqualTo(0).WithMessage("O estoque mínimo não pode ser negativo.")
            .LessThan(1_000_000).WithMessage("Valor muito alto.");
        RuleFor(r => r.Observacoes).MaximumLength(ItemEstoqueConfiguration.TamanhoObservacoes);
    }
}

public class EntradaEstoqueRequestValidator : AbstractValidator<EntradaEstoqueRequest>
{
    public EntradaEstoqueRequestValidator()
    {
        RuleFor(r => r.Lote)
            .NotEmpty().WithMessage("Informe o número do lote.")
            .MaximumLength(LoteEstoqueConfiguration.TamanhoNumero);
        RuleFor(r => r.Validade).NotNull().WithMessage("Informe a validade do lote.");
        RuleFor(r => r.Quantidade).Quantidade();
        RuleFor(r => r.Motivo)
            .Must(m => EstoqueService.MotivosDeEntrada.Contains(m))
            .WithMessage("Motivo de entrada inválido.");
        RuleFor(r => r.Observacao).MaximumLength(MovimentacaoEstoqueConfiguration.TamanhoObservacao);
    }
}

public class SaidaEstoqueRequestValidator : AbstractValidator<SaidaEstoqueRequest>
{
    public SaidaEstoqueRequestValidator()
    {
        RuleFor(r => r.Quantidade).Quantidade();
        RuleFor(r => r.Motivo)
            .Must(m => EstoqueService.MotivosDeSaida.Contains(m))
            .WithMessage("Motivo de saída inválido.");
        RuleFor(r => r.Observacao).MaximumLength(MovimentacaoEstoqueConfiguration.TamanhoObservacao);
    }
}

internal static class RegrasEstoque
{
    // Duas casas decimais, como no banco (decimal(12,2)): frações para mL, por exemplo.
    public static IRuleBuilderOptions<T, decimal> Quantidade<T>(this IRuleBuilder<T, decimal> regra) =>
        regra
            .GreaterThan(0).WithMessage("Informe uma quantidade maior que zero.")
            .LessThan(1_000_000).WithMessage("Quantidade muito alta.")
            .Must(q => decimal.Round(q, 2) == q).WithMessage("Use no máximo duas casas decimais.");
}
