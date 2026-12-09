using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Internacoes;

namespace VetCareApi.Validators.Internacoes;

public class SalvarLeitoRequestValidator : AbstractValidator<SalvarLeitoRequest>
{
    public SalvarLeitoRequestValidator()
    {
        RuleFor(r => r.Identificacao)
            .NotEmpty().WithMessage("Informe a identificação do leito (ex.: Canil 03).")
            .MaximumLength(LeitoConfiguration.TamanhoIdentificacao);
    }
}

public class InternarRequestValidator : AbstractValidator<InternarRequest>
{
    public InternarRequestValidator()
    {
        RuleFor(r => r.AnimalId).GreaterThan(0).WithMessage("Selecione o paciente.");
        RuleFor(r => r.LeitoId).GreaterThan(0).WithMessage("Escolha o leito.");
        RuleFor(r => r.Motivo)
            .NotEmpty().WithMessage("Informe o motivo da internação.")
            .MaximumLength(InternacaoConfiguration.TamanhoMotivo);
        RuleFor(r => r.Status).IsInEnum().WithMessage("Status inválido.");
    }
}

public class AlterarStatusInternacaoRequestValidator : AbstractValidator<AlterarStatusInternacaoRequest>
{
    public AlterarStatusInternacaoRequestValidator()
    {
        RuleFor(r => r.Status).IsInEnum().WithMessage("Status inválido.");
    }
}

public class AltaRequestValidator : AbstractValidator<AltaRequest>
{
    public AltaRequestValidator()
    {
        // RN11: a alta médica é registrada, não apenas marcada.
        RuleFor(r => r.ResumoAlta)
            .NotEmpty().WithMessage("Descreva a alta médica (condição de saída e orientações).")
            .MaximumLength(InternacaoConfiguration.TamanhoResumoAlta);
    }
}
