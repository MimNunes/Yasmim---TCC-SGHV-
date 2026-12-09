using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Paciente (classe Animal do diagrama). RF01.
public class Animal
{
    public int Id { get; set; }

    // RN03: nome, espécie, sexo e data de nascimento são obrigatórios.
    public string Nome { get; set; } = string.Empty;
    public string Especie { get; set; } = string.Empty;
    public SexoAnimal Sexo { get; set; }
    public DateOnly DataNascimento { get; set; }

    public string? Raca { get; set; }
    public decimal? Peso { get; set; }
    public string? Microchip { get; set; }
    public string? Alergias { get; set; }
    public string? ObservacoesClinicas { get; set; }

    public bool Ativo { get; set; } = true;
    public DateTime DataCriacao { get; set; }

    // RN01: todo animal tem tutor.
    public int TutorId { get; set; }
    public Tutor Tutor { get; set; } = null!;

    // RF13: carteira de vacinação.
    public List<Vacinacao> Vacinacoes { get; set; } = [];
}
