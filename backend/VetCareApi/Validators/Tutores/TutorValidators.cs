using FluentValidation;
using VetCareApi.DTOs.Tutores;
using VetCareApi.Validators.Comum;
using VetCareApi.Validators.Funcionarios;

namespace VetCareApi.Validators.Tutores;

public class ListarTutoresQueryValidator : FiltroPaginadoValidator<ListarTutoresQuery>;

public class DefinirAcessoTutorRequestValidator : AbstractValidator<DefinirAcessoTutorRequest>
{
    public DefinirAcessoTutorRequestValidator()
    {
        RuleFor(r => r.Senha).SenhaForte();
    }
}

public class SalvarTutorRequestValidator : AbstractValidator<SalvarTutorRequest>
{
    private static readonly string[] Ufs =
    [
        "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
        "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"
    ];

    public SalvarTutorRequestValidator()
    {
        // RN03: nome, CPF e telefone obrigatórios.
        RuleFor(r => r.Nome)
            .NotEmpty().WithMessage("Informe o nome.")
            .MaximumLength(150).WithMessage("O nome deve ter no máximo 150 caracteres.");
        RuleFor(r => r.Cpf).NotEmpty().WithMessage("Informe o CPF.").DependentRules(() =>
            RuleFor(r => r.Cpf).Cpf());
        RuleFor(r => r.Telefone).NotEmpty().WithMessage("Informe o telefone.").DependentRules(() =>
            RuleFor(r => r.Telefone).Telefone());

        RuleFor(r => r.Email)
            .EmailAddress().WithMessage("E-mail inválido.")
            .MaximumLength(256)
            .When(r => !string.IsNullOrWhiteSpace(r.Email));

        RuleFor(r => r.Cep).Cep();
        RuleFor(r => r.Logradouro).MaximumLength(150);
        RuleFor(r => r.Numero).MaximumLength(10);
        RuleFor(r => r.Complemento).MaximumLength(60);
        RuleFor(r => r.Bairro).MaximumLength(80);
        RuleFor(r => r.Cidade).MaximumLength(80);
        RuleFor(r => r.Uf)
            .Must(uf => Ufs.Contains(uf!.Trim().ToUpperInvariant())).WithMessage("UF inválida.")
            .When(r => !string.IsNullOrWhiteSpace(r.Uf));
    }
}
