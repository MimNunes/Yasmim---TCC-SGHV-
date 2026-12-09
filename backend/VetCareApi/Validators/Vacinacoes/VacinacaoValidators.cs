using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Vacinacoes;

namespace VetCareApi.Validators.Vacinacoes;

public class ListarVacinacoesQueryValidator : AbstractValidator<ListarVacinacoesQuery>
{
    public ListarVacinacoesQueryValidator()
    {
        RuleFor(q => q.AnimalId).GreaterThan(0).WithMessage("Informe o paciente.");
    }
}

public class ListarReforcosQueryValidator : AbstractValidator<ListarReforcosQuery>
{
    public ListarReforcosQueryValidator()
    {
        RuleFor(q => q.Dias).InclusiveBetween(0, 365);
    }
}

// RN20: imunobiológico, data de aplicação, lote e data de reforço são obrigatórios.
public class RegistrarVacinacaoRequestValidator : AbstractValidator<RegistrarVacinacaoRequest>
{
    public RegistrarVacinacaoRequestValidator()
    {
        RuleFor(r => r.AnimalId).GreaterThan(0).WithMessage("Informe o paciente.");
        RuleFor(r => r.Imunobiologico)
            .NotEmpty().WithMessage("Informe o imunobiológico (vacina).")
            .MaximumLength(VacinacaoConfiguration.TamanhoImunobiologico);
        RuleFor(r => r.DataAplicacao).NotNull().WithMessage("Informe a data de aplicação.");
        RuleFor(r => r.Lote)
            .NotEmpty().WithMessage("Informe o lote da vacina.")
            .MaximumLength(VacinacaoConfiguration.TamanhoLote);
        RuleFor(r => r.DataReforco)
            .NotNull().WithMessage("Informe a data prevista do reforço.")
            .DependentRules(() => RuleFor(r => r.DataReforco)
                .Must((r, reforco) => r.DataAplicacao is null || reforco > r.DataAplicacao)
                .WithMessage("O reforço deve ser depois da data de aplicação."));
        RuleFor(r => r.Observacoes).MaximumLength(VacinacaoConfiguration.TamanhoObservacoes);
    }
}
