namespace VetCareApi.Models;

public class RefreshToken
{
    public int Id { get; set; }

    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;

    // Guarda-se só o hash SHA-256: um vazamento do banco não expõe tokens utilizáveis.
    public string TokenHash { get; set; } = string.Empty;

    public DateTime DataCriacao { get; set; }
    public DateTime DataExpiracao { get; set; }

    // Preenchida na rotação (refresh) ou no logout.
    public DateTime? DataRevogacao { get; set; }
}
