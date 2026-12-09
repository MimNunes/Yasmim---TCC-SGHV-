using System.Text.RegularExpressions;
using FluentValidation;
using VetCareApi.DTOs.Funcionarios;
using VetCareApi.Models;
using VetCareApi.Validators.Comum;

namespace VetCareApi.Validators.Funcionarios;

public class ListarFuncionariosQueryValidator : FiltroPaginadoValidator<ListarFuncionariosQuery>
{
    public ListarFuncionariosQueryValidator()
    {
        RuleFor(f => f.Perfil)
            .Must(p => Perfis.Todos.Contains(p)).WithMessage("Perfil inválido.")
            .When(f => !string.IsNullOrWhiteSpace(f.Perfil));
    }
}

public partial class SalvarFuncionarioRequestValidator : AbstractValidator<SalvarFuncionarioRequest>
{
    // Perfis atribuíveis a funcionários. "Tutor" é exclusivo dos responsáveis.
    public static readonly string[] PerfisDeFuncionario = [Perfis.Administrador, Perfis.Veterinario, Perfis.Atendente];

    [GeneratedRegex(@"^CRMV-?\s?[A-Z]{2}\s?\d{1,6}$", RegexOptions.IgnoreCase)]
    private static partial Regex FormatoCrmv();

    public SalvarFuncionarioRequestValidator()
    {
        RuleFor(r => r.Nome)
            .NotEmpty().WithMessage("Informe o nome completo.")
            .MaximumLength(150);
        RuleFor(r => r.Cpf).NotEmpty().WithMessage("Informe o CPF.").DependentRules(() =>
            RuleFor(r => r.Cpf).Cpf());
        RuleFor(r => r.Rg).MaximumLength(20);
        RuleFor(r => r.DataNascimento)
            .LessThan(DateOnly.FromDateTime(DateTime.Today)).WithMessage("Data de nascimento inválida.")
            .When(r => r.DataNascimento is not null);
        RuleFor(r => r.Sexo).IsInEnum().WithMessage("Sexo inválido.");

        RuleFor(r => r.Cargo)
            .NotEmpty().WithMessage("Informe o cargo.")
            .MaximumLength(60);
        RuleFor(r => r.Departamento).MaximumLength(60);
        RuleFor(r => r.TipoContrato).IsInEnum().WithMessage("Tipo de contrato inválido.");
        RuleFor(r => r.DataAdmissao).NotNull().WithMessage("Informe a data de admissão.");
        RuleFor(r => r.Salario).GreaterThanOrEqualTo(0).WithMessage("Salário inválido.");
        RuleFor(r => r.CargaHoraria).InclusiveBetween(1, 60).WithMessage("Carga horária semanal entre 1 e 60 horas.");
        RuleFor(r => r.Especialidade).MaximumLength(100);

        RuleFor(r => r.Telefone).NotEmpty().WithMessage("Informe o telefone.").DependentRules(() =>
            RuleFor(r => r.Telefone).Telefone());
        RuleFor(r => r.Email)
            .NotEmpty().WithMessage("Informe o e-mail. Ele é o login do funcionário.")
            .EmailAddress().WithMessage("E-mail inválido.")
            .MaximumLength(256);
        RuleFor(r => r.Cep).Cep();
        RuleFor(r => r.Cidade).MaximumLength(80);
        RuleFor(r => r.Uf).Length(2).WithMessage("UF inválida.").When(r => !string.IsNullOrWhiteSpace(r.Uf));

        RuleFor(r => r.Perfil)
            .NotEmpty().WithMessage("Selecione o perfil de acesso.")
            .Must(p => PerfisDeFuncionario.Contains(p)).WithMessage("Perfil de acesso inválido.");

        // RN07 depende de identificar o veterinário: CRMV obrigatório para esse perfil.
        RuleFor(r => r.Crmv)
            .NotEmpty().WithMessage("Informe o CRMV do veterinário.")
            .When(r => r.Perfil == Perfis.Veterinario);
        RuleFor(r => r.Crmv)
            .Must(c => FormatoCrmv().IsMatch(c!.Trim())).WithMessage("CRMV inválido. Use o formato CRMV-UF 00000.")
            .When(r => !string.IsNullOrWhiteSpace(r.Crmv));
    }
}

public class CriarFuncionarioRequestValidator : AbstractValidator<CriarFuncionarioRequest>
{
    public CriarFuncionarioRequestValidator()
    {
        Include(new SalvarFuncionarioRequestValidator());
        RuleFor(r => r.Senha).SenhaForte();
    }
}

public class RedefinirSenhaRequestValidator : AbstractValidator<RedefinirSenhaRequest>
{
    public RedefinirSenhaRequestValidator()
    {
        RuleFor(r => r.NovaSenha).SenhaForte();
    }
}

public static class RegrasSenha
{
    // Mesma política do AddIdentityCore no Program.cs; aqui para responder com todos os erros de uma vez.
    public static IRuleBuilderOptions<T, string> SenhaForte<T>(this IRuleBuilder<T, string> regra) =>
        regra
            .NotEmpty().WithMessage("Informe a senha.")
            .MinimumLength(8).WithMessage("A senha deve ter pelo menos 8 caracteres.")
            .Matches("[A-Z]").WithMessage("A senha deve conter ao menos uma letra maiúscula.")
            .Matches("[a-z]").WithMessage("A senha deve conter ao menos uma letra minúscula.")
            .Matches("[0-9]").WithMessage("A senha deve conter ao menos um número.");
}
