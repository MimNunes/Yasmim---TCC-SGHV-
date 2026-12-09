namespace VetCareApi.Exceptions;

// Erros previsíveis de negócio. O GlobalExceptionHandler converte cada um no status HTTP correspondente.
public abstract class DominioException(string mensagem) : Exception(mensagem)
{
    public abstract int StatusCode { get; }
    public abstract string Titulo { get; }
}

public class NaoEncontradoException(string mensagem) : DominioException(mensagem)
{
    public override int StatusCode => StatusCodes.Status404NotFound;
    public override string Titulo => "Registro não encontrado";
}

public class ConflitoException(string mensagem) : DominioException(mensagem)
{
    public override int StatusCode => StatusCodes.Status409Conflict;
    public override string Titulo => "Conflito";
}

// Violação de regra de negócio (RN) que não é conflito de unicidade — ex.: RN05, RN09, RN14.
public class RegraNegocioException(string mensagem) : DominioException(mensagem)
{
    public override int StatusCode => StatusCodes.Status422UnprocessableEntity;
    public override string Titulo => "Regra de negócio violada";
}

public class NaoAutorizadoException(string mensagem) : DominioException(mensagem)
{
    public override int StatusCode => StatusCodes.Status401Unauthorized;
    public override string Titulo => "Não autorizado";
}
