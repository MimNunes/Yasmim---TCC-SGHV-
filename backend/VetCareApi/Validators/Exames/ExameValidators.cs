using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Exames;

namespace VetCareApi.Validators.Exames;

public class ListarExamesQueryValidator : AbstractValidator<ListarExamesQuery>
{
    public ListarExamesQueryValidator()
    {
        RuleFor(q => q.Pagina).GreaterThan(0);
        RuleFor(q => q.TamanhoPagina).InclusiveBetween(1, 100);
        RuleFor(q => q.Situacao).IsInEnum();
    }
}

public class SolicitarExameRequestValidator : AbstractValidator<SolicitarExameRequest>
{
    public SolicitarExameRequestValidator()
    {
        RuleFor(r => r.AnimalId).GreaterThan(0).WithMessage("Selecione o paciente.");
        RuleFor(r => r.Tipo)
            .NotEmpty().WithMessage("Escolha o tipo de exame.")
            .MaximumLength(ExameConfiguration.TamanhoTipo);
        RuleFor(r => r.Categoria).IsInEnum().WithMessage("Categoria de exame inválida.");
        RuleFor(r => r.Prioridade).IsInEnum().WithMessage("Prioridade inválida.");
        RuleFor(r => r.PrazoHoras)
            .InclusiveBetween(1, 24 * 30).WithMessage("A previsão de resultado deve ficar entre 1 hora e 30 dias.")
            .When(r => r.PrazoHoras is not null);
        RuleFor(r => r.HipoteseDiagnostica).MaximumLength(ExameConfiguration.TamanhoHipotese);
        RuleFor(r => r.ObservacoesLaboratorio).MaximumLength(ExameConfiguration.TamanhoObservacoes);
    }
}

public class RegistrarResultadoRequestValidator : AbstractValidator<RegistrarResultadoRequest>
{
    public RegistrarResultadoRequestValidator()
    {
        RuleFor(r => r.Laudo).MaximumLength(ExameConfiguration.TamanhoLaudo);
        RuleFor(r => r.Parametros)
            .Must(p => p is null || p.Count <= 60).WithMessage("Informe no máximo 60 parâmetros.");
        RuleForEach(r => r.Parametros).SetValidator(new ParametroExameRequestValidator());
    }
}

public class ParametroExameRequestValidator : AbstractValidator<ParametroExameRequest>
{
    public ParametroExameRequestValidator()
    {
        RuleFor(p => p.Nome)
            .NotEmpty().WithMessage("Informe o parâmetro.")
            .MaximumLength(ParametroExameConfiguration.TamanhoNome);
        RuleFor(p => p.Resultado)
            .NotEmpty().WithMessage("Informe o resultado.")
            .MaximumLength(ParametroExameConfiguration.TamanhoResultado);
        RuleFor(p => p.Referencia).MaximumLength(ParametroExameConfiguration.TamanhoReferencia);
        RuleFor(p => p.Situacao).IsInEnum().WithMessage("Situação inválida.");
    }
}

public class InterpretacaoExameRequestValidator : AbstractValidator<InterpretacaoExameRequest>
{
    public InterpretacaoExameRequestValidator()
    {
        RuleFor(r => r.Interpretacao)
            .NotEmpty().WithMessage("Escreva a interpretação.")
            .MaximumLength(ExameConfiguration.TamanhoInterpretacao);
    }
}

public class CancelarExameRequestValidator : AbstractValidator<CancelarExameRequest>
{
    public CancelarExameRequestValidator()
    {
        RuleFor(r => r.Motivo)
            .NotEmpty().WithMessage("Informe o motivo do cancelamento.")
            .MaximumLength(ExameConfiguration.TamanhoMotivoCancelamento);
    }
}
