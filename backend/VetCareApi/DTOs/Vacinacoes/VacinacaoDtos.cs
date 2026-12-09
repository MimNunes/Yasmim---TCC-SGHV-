namespace VetCareApi.DTOs.Vacinacoes;

public class ListarVacinacoesQuery
{
    public int AnimalId { get; set; }
}

// RN21: reforços que vencem nos próximos N dias, incluindo os atrasados.
public class ListarReforcosQuery
{
    public int Dias { get; set; } = 30;
}

public record RegistrarVacinacaoRequest(
    int AnimalId,
    string Imunobiologico,
    DateOnly? DataAplicacao,
    string Lote,
    DateOnly? DataReforco,
    string? Observacoes);

public record VacinacaoResponse(
    int Id,
    int AnimalId,
    string Imunobiologico,
    DateOnly DataAplicacao,
    string Lote,
    DateOnly DataReforco,
    string? Observacoes,
    string VeterinarioNome,
    // Outra dose do mesmo imunobiológico aplicada depois: o reforço desta já foi feito.
    bool ReforcoAplicado);

// Linha da lista de reforços a vencer (RN21), com o contato do responsável para a equipe avisar.
public record ReforcoPendenteResponse(
    int VacinacaoId,
    int AnimalId,
    string AnimalNome,
    string AnimalEspecie,
    int TutorId,
    string TutorNome,
    string TutorTelefone,
    string Imunobiologico,
    DateOnly DataAplicacao,
    DateOnly DataReforco);
