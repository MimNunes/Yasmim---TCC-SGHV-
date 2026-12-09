using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.AreaTutor;
using VetCareApi.DTOs.Consultas;
using VetCareApi.DTOs.Financeiro;
using VetCareApi.DTOs.Tutores;
using VetCareApi.DTOs.Vacinacoes;

namespace VetCareApi.DTOs.DadosPessoais;

// LGPD, art. 18, II e V: cópia dos dados do titular (acesso e portabilidade), em formato estruturado (JSON).
// Reúne o cadastro, os animais com vacinas e atendimentos, as consultas e as cobranças.
public record DadosTitularResponse(
    DateTime GeradoEm,
    string Controlador,
    TutorResponse Cadastro,
    IReadOnlyList<AnimalDoTitular> Animais,
    IReadOnlyList<ConsultaResponse> Consultas,
    IReadOnlyList<CobrancaResumoResponse> Cobrancas);

public record AnimalDoTitular(
    AnimalResponse Animal,
    IReadOnlyList<VacinacaoResponse> Vacinas,
    IReadOnlyList<AtendimentoTutorResponse> Atendimentos);
