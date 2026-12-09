using FluentValidation;
using VetCareApi.DTOs.Consultas;
using VetCareApi.Utils;

namespace VetCareApi.Validators.Consultas;

public class ListarConsultasQueryValidator : AbstractValidator<ListarConsultasQuery>
{
    // Limita o volume da agenda: até 6 semanas por consulta (visão mensal com sobra).
    private const int MaximoDias = 42;

    public ListarConsultasQueryValidator()
    {
        RuleFor(q => q.Inicio).NotEmpty().WithMessage("Informe o início do período.");
        RuleFor(q => q.Fim)
            .NotEmpty().WithMessage("Informe o fim do período.")
            .GreaterThan(q => q.Inicio).WithMessage("O fim do período deve ser depois do início.");
        RuleFor(q => q)
            .Must(q => (q.Fim - q.Inicio).TotalDays <= MaximoDias)
            .WithName("Fim")
            .WithMessage($"O período pode ter no máximo {MaximoDias} dias.");
    }
}

public class SalvarConsultaRequestValidator : AbstractValidator<SalvarConsultaRequest>
{
    public SalvarConsultaRequestValidator(TimeProvider tempo)
    {
        RuleFor(r => r.AnimalId).GreaterThan(0).WithMessage("Selecione o paciente.");
        RuleFor(r => r.VeterinarioId).GreaterThan(0).WithMessage("Selecione o veterinário.");

        RuleFor(r => r.DataHora)
            .NotNull().WithMessage("Informe a data e o horário.")
            .DependentRules(() => RuleFor(r => r.DataHora)
                .Must(d => Fuso.ParaUtc(d!.Value) > tempo.GetUtcNow().UtcDateTime)
                .WithMessage("Não é possível agendar no passado."));

        RuleFor(r => r.DuracaoMinutos)
            .InclusiveBetween(10, 480).WithMessage("A duração deve ficar entre 10 minutos e 8 horas.")
            .Must(d => d % 5 == 0).WithMessage("A duração deve ser múltipla de 5 minutos.")
            .When(r => r.DuracaoMinutos is not null);

        RuleFor(r => r.Tipo)
            .NotNull().WithMessage("Informe o tipo de atendimento.")
            .IsInEnum().WithMessage("Tipo de atendimento inválido.");
        RuleFor(r => r.Motivo).MaximumLength(500);
        RuleFor(r => r.Observacoes).MaximumLength(2000);
    }
}

public class CancelarConsultaRequestValidator : AbstractValidator<CancelarConsultaRequest>
{
    public CancelarConsultaRequestValidator()
    {
        // RN06
        RuleFor(r => r.Motivo)
            .NotEmpty().WithMessage("Informe o motivo do cancelamento.")
            .MaximumLength(500);
    }
}
