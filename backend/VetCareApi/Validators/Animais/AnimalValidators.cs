using FluentValidation;
using VetCareApi.DTOs.Animais;
using VetCareApi.Validators.Comum;

namespace VetCareApi.Validators.Animais;

public class ListarAnimaisQueryValidator : FiltroPaginadoValidator<ListarAnimaisQuery>;

public class SalvarAnimalRequestValidator : AbstractValidator<SalvarAnimalRequest>
{
    public SalvarAnimalRequestValidator(TimeProvider tempo)
    {
        // RN01: animal sem tutor não é aceito.
        RuleFor(r => r.TutorId).GreaterThan(0).WithMessage("Selecione o responsável pelo animal.");

        // RN03: nome, espécie, sexo e data de nascimento obrigatórios.
        RuleFor(r => r.Nome)
            .NotEmpty().WithMessage("Informe o nome do animal.")
            .MaximumLength(100);
        RuleFor(r => r.Especie)
            .NotEmpty().WithMessage("Informe a espécie.")
            .MaximumLength(50);
        RuleFor(r => r.Sexo)
            .NotNull().WithMessage("Informe o sexo.")
            .IsInEnum().WithMessage("Sexo inválido.");
        RuleFor(r => r.DataNascimento)
            .NotNull().WithMessage("Informe a data de nascimento.")
            .DependentRules(() => RuleFor(r => r.DataNascimento)
                .Must(d => d <= DateOnly.FromDateTime(tempo.GetLocalNow().DateTime))
                .WithMessage("A data de nascimento não pode estar no futuro."));

        RuleFor(r => r.Raca).MaximumLength(80);
        RuleFor(r => r.Peso)
            .GreaterThan(0).WithMessage("O peso deve ser maior que zero.")
            .LessThanOrEqualTo(2000).WithMessage("Peso acima do limite (2.000 kg).");
        RuleFor(r => r.Microchip).MaximumLength(20);
        RuleFor(r => r.Alergias).MaximumLength(500);
        RuleFor(r => r.ObservacoesClinicas).MaximumLength(2000);
    }
}
