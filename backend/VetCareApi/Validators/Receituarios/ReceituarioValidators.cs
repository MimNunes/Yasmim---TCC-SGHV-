using FluentValidation;
using VetCareApi.Configuration;
using VetCareApi.DTOs.Receituarios;

namespace VetCareApi.Validators.Receituarios;

public class ListarReceituariosQueryValidator : AbstractValidator<ListarReceituariosQuery>
{
    public ListarReceituariosQueryValidator()
    {
        RuleFor(q => q)
            .Must(q => q.ProntuarioId is not null || q.AnimalId is not null)
            .WithName("Filtro")
            .WithMessage("Informe o prontuário ou o paciente.");
    }
}

public class EmitirReceituarioRequestValidator : AbstractValidator<EmitirReceituarioRequest>
{
    public EmitirReceituarioRequestValidator()
    {
        RuleFor(r => r.ProntuarioId).GreaterThan(0).WithMessage("Informe o atendimento.");
        RuleFor(r => r.Orientacoes).MaximumLength(ReceituarioConfiguration.TamanhoOrientacoes);
        RuleFor(r => r.Itens)
            .NotEmpty().WithMessage("Inclua ao menos um medicamento.")
            .Must(i => i is null || i.Count <= 20).WithMessage("Inclua no máximo 20 medicamentos.")
            // O mesmo item do estoque duas vezes confundiria a baixa: some as quantidades numa linha só.
            .Must(i => i is null || i.Where(x => x.ItemEstoqueId is not null)
                .GroupBy(x => x.ItemEstoqueId).All(g => g.Count() == 1))
            .WithMessage("O mesmo medicamento do estoque aparece mais de uma vez.");
        RuleForEach(r => r.Itens).SetValidator(new ItemReceituarioRequestValidator());
    }
}

public class ItemReceituarioRequestValidator : AbstractValidator<ItemReceituarioRequest>
{
    public ItemReceituarioRequestValidator()
    {
        RuleFor(i => i.Medicamento)
            .NotEmpty().WithMessage("Informe o medicamento.")
            .MaximumLength(ItemReceituarioConfiguration.TamanhoMedicamento)
            .When(i => i.ItemEstoqueId is null);
        RuleFor(i => i.Posologia)
            .NotEmpty().WithMessage("Informe a posologia (dose, frequência e duração).")
            .MaximumLength(ItemReceituarioConfiguration.TamanhoPosologia);
        RuleFor(i => i.QuantidadeDispensada)
            .Null().WithMessage("Só medicamentos do estoque podem ser dispensados pela clínica.")
            .When(i => i.ItemEstoqueId is null);
        RuleFor(i => i.QuantidadeDispensada!.Value)
            .GreaterThan(0).WithMessage("Informe uma quantidade maior que zero.")
            .LessThan(1_000_000)
            .Must(q => decimal.Round(q, 2) == q).WithMessage("Use no máximo duas casas decimais.")
            .When(i => i.QuantidadeDispensada is not null);
    }
}
