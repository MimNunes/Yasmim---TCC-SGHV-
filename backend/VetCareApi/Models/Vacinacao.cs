namespace VetCareApi.Models;

// Dose aplicada (classe Vacinação do diagrama). RF13, RN20.
// O conjunto das doses de um animal é a sua carteira de vacinação.
public class Vacinacao
{
    public int Id { get; set; }

    public int AnimalId { get; set; }
    public Animal Animal { get; set; } = null!;

    // RN20: imunobiológico, data de aplicação, lote e data de reforço prevista.
    public string Imunobiologico { get; set; } = string.Empty;
    public DateOnly DataAplicacao { get; set; }
    public string Lote { get; set; } = string.Empty;
    public DateOnly DataReforco { get; set; }
    public string? Observacoes { get; set; }

    // Veterinário responsável pela aplicação (mesmo critério da RN07).
    public int VeterinarioId { get; set; }
    public Funcionario Veterinario { get; set; } = null!;

    public DateTime DataRegistro { get; set; }
}
