using Microsoft.AspNetCore.Diagnostics;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace VetCareApi.Exceptions;

// Ponto único de conversão de exceções em ProblemDetails. Controllers não tratam exceções.
public sealed class GlobalExceptionHandler(
    IProblemDetailsService problemDetails,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    // Erros 2627 (unique constraint) e 2601 (unique index) do SQL Server.
    private static readonly int[] ErrosDeDuplicidade = [2627, 2601];

    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken ct)
    {
        var (status, titulo, detalhe) = exception switch
        {
            DominioException e => (e.StatusCode, e.Titulo, e.Message),

            DbUpdateException { InnerException: SqlException sql } when ErrosDeDuplicidade.Contains(sql.Number)
                => (StatusCodes.Status409Conflict, "Registro duplicado",
                    "Já existe um registro com os mesmos dados de identificação."),

            _ => (StatusCodes.Status500InternalServerError, "Erro interno",
                  "Ocorreu um erro inesperado. Tente novamente mais tarde.")
        };

        // Só o tipo e a rota vão para o log: a mensagem de exceções do banco pode conter dados pessoais (LGPD).
        if (status == StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Erro não tratado em {Metodo} {Rota}", http.Request.Method, http.Request.Path);

        http.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            ProblemDetails = { Status = status, Title = titulo, Detail = detalhe }
        });
    }
}
