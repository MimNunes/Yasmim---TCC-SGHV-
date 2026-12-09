using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Prontuarios;
using VetCareApi.Utils;

namespace VetCareApi.Validators.Prontuarios;

public class ListarProntuariosQueryValidator : AbstractValidator<ListarProntuariosQuery>
{
    public ListarProntuariosQueryValidator()
    {
        RuleFor(q => q.AnimalId).GreaterThan(0).WithMessage("Informe o paciente.");
    }
}

public class AbrirProntuarioRequestValidator : AbstractValidator<AbrirProntuarioRequest>
{
    public AbrirProntuarioRequestValidator()
    {
        RuleFor(r => r.ConsultaId).GreaterThan(0).WithMessage("Informe a consulta.");
    }
}

public class SalvarProntuarioRequestValidator : AbstractValidator<SalvarProntuarioRequest>
{
    public SalvarProntuarioRequestValidator()
    {
        const int max = ProntuarioConfiguration.TamanhoCampoClinico;
        RuleFor(r => r.Anamnese).MaximumLength(max);
        RuleFor(r => r.Diagnostico).MaximumLength(max);
        RuleFor(r => r.EvolucaoClinica).MaximumLength(max);
        RuleFor(r => r.Tratamento).MaximumLength(max);
    }
}

public class EncerrarProntuarioRequestValidator : AbstractValidator<EncerrarProntuarioRequest>
{
    public EncerrarProntuarioRequestValidator(TimeProvider tempo)
    {
        const int max = ProntuarioConfiguration.TamanhoCampoClinico;
        RuleFor(r => r.Anamnese).MaximumLength(max);
        RuleFor(r => r.Diagnostico).MaximumLength(max);
        RuleFor(r => r.EvolucaoClinica).MaximumLength(max);
        RuleFor(r => r.Tratamento).MaximumLength(max);
        RuleFor(r => r.Retorno!).SetValidator(new RetornoRequestValidator(tempo)).When(r => r.Retorno is not null);
    }
}

// Mesmos limites do agendamento de consulta (SalvarConsultaRequestValidator).
public class RetornoRequestValidator : AbstractValidator<RetornoRequest>
{
    public RetornoRequestValidator(TimeProvider tempo)
    {
        RuleFor(r => r.DataHora)
            .NotNull().WithMessage("Informe a data e o horário do retorno.")
            .DependentRules(() => RuleFor(r => r.DataHora)
                .Must(d => Fuso.ParaUtc(d!.Value) > tempo.GetUtcNow().UtcDateTime)
                .WithMessage("O retorno precisa ser agendado para depois de agora."));

        RuleFor(r => r.DuracaoMinutos)
            .InclusiveBetween(10, 480).WithMessage("A duração deve ficar entre 10 minutos e 8 horas.")
            .Must(d => d % 5 == 0).WithMessage("A duração deve ser múltipla de 5 minutos.")
            .When(r => r.DuracaoMinutos is not null);

        RuleFor(r => r.Motivo).MaximumLength(500);
    }
}

public class AditamentoRequestValidator : AbstractValidator<AditamentoRequest>
{
    public AditamentoRequestValidator()
    {
        // RN08
        RuleFor(r => r.Texto)
            .NotEmpty().WithMessage("Descreva a correção ou o complemento.")
            .MaximumLength(AditamentoProntuarioConfiguration.TamanhoTexto);
    }
}
