using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace VetCareApi.Validators;

// Executa o validador FluentValidation de cada argumento da action antes do controller.
// Substitui o pacote FluentValidation.AspNetCore (auto-validação), descontinuado pelos autores.
public sealed class ValidacaoFilter(IServiceProvider services) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        foreach (var argumento in context.ActionArguments.Values)
        {
            if (argumento is null) continue;

            var tipoValidador = typeof(IValidator<>).MakeGenericType(argumento.GetType());
            if (services.GetService(tipoValidador) is not IValidator validador) continue;

            var resultado = await validador.ValidateAsync(
                new ValidationContext<object>(argumento), context.HttpContext.RequestAborted);

            foreach (var erro in resultado.Errors)
                context.ModelState.AddModelError(erro.PropertyName, erro.ErrorMessage);
        }

        if (!context.ModelState.IsValid && context.Controller is ControllerBase controller)
        {
            context.Result = controller.ValidationProblem(
                title: "Dados inválidos.", modelStateDictionary: context.ModelState);
            return;
        }

        await next();
    }
}
