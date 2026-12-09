using FluentValidation;
using VetCareApi.DTOs.Comum;
using VetCareApi.Utils;

namespace VetCareApi.Validators.Comum;

public static class RegrasComuns
{
    public static IRuleBuilderOptions<T, string?> Cpf<T>(this IRuleBuilder<T, string?> regra) =>
        regra.Must(Documentos.CpfValido).WithMessage("CPF inválido.");

    // Fixo (10 dígitos) ou celular (11 dígitos), com DDD.
    public static IRuleBuilderOptions<T, string?> Telefone<T>(this IRuleBuilder<T, string?> regra) =>
        regra.Must(t => Documentos.SomenteDigitos(t).Length is 10 or 11)
            .WithMessage("Telefone inválido. Informe DDD e número.");

    public static IRuleBuilderOptions<T, string?> Cep<T>(this IRuleBuilder<T, string?> regra) =>
        regra.Must(c => string.IsNullOrWhiteSpace(c) || Documentos.SomenteDigitos(c).Length == 8)
            .WithMessage("CEP inválido.");
}

public class FiltroPaginadoValidator<T> : AbstractValidator<T> where T : FiltroPaginado
{
    public FiltroPaginadoValidator()
    {
        RuleFor(f => f.Pagina).GreaterThanOrEqualTo(1).WithMessage("A página deve ser 1 ou maior.");
        RuleFor(f => f.TamanhoPagina).InclusiveBetween(1, 100)
            .WithMessage("O tamanho da página deve estar entre 1 e 100.");
        RuleFor(f => f.Busca).MaximumLength(100);
    }
}
