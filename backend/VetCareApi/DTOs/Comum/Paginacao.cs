namespace VetCareApi.DTOs.Comum;

// Filtro base das listagens (RF14). Paginar é necessário para manter o RNF01 (≤ 3 s) com muitos registros.
public class FiltroPaginado
{
    public string? Busca { get; set; }
    public int Pagina { get; set; } = 1;
    public int TamanhoPagina { get; set; } = 20;
    public bool IncluirInativos { get; set; }
}

public record PaginaResponse<T>(IReadOnlyList<T> Itens, int Total, int Pagina, int TamanhoPagina);
