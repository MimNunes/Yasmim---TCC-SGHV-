using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Leito de internação (classe Leito do diagrama). RF05.
// "ocupado" do diagrama não é persistido: é derivado de uma internação ativa no leito (evita estado
// contraditório com a RN10).
public class Leito
{
    public int Id { get; set; }
    public string Identificacao { get; set; } = string.Empty; // ex.: "Canil 03"
    public bool Ativo { get; set; } = true;

    public List<Internacao> Internacoes { get; set; } = [];
}

// Internação de um animal (classe Internação do diagrama). RF05, RN10, RN11.
public class Internacao
{
    public int Id { get; set; }

    public int AnimalId { get; set; }
    public Animal Animal { get; set; } = null!;

    public int LeitoId { get; set; }
    public Leito Leito { get; set; } = null!;

    // Veterinário responsável pela internação (RF05).
    public int VeterinarioId { get; set; }
    public Funcionario Veterinario { get; set; } = null!;

    public DateTime DataEntrada { get; set; }
    public string Motivo { get; set; } = string.Empty;
    public StatusInternacao Status { get; set; } = StatusInternacao.EmObservacao;

    // RN11: alta médica com o veterinário que a assina, a data de saída e o resumo.
    public DateTime? DataSaida { get; set; }
    public int? VeterinarioAltaId { get; set; }
    public Funcionario? VeterinarioAlta { get; set; }
    public string? ResumoAlta { get; set; }

    public bool Ativa => DataSaida is null;
}
