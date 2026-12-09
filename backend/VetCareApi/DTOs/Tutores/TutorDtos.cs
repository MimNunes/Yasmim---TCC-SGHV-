using VetCareApi.DTOs.Animais;
using VetCareApi.DTOs.Comum;

namespace VetCareApi.DTOs.Tutores;

public class ListarTutoresQuery : FiltroPaginado;

// Usado na criação e na edição. CPF, telefone e CEP aceitam máscara; são gravados só com dígitos.
public record SalvarTutorRequest(
    string Nome,
    string Cpf,
    string Telefone,
    string? Email,
    string? Cep,
    string? Logradouro,
    string? Numero,
    string? Complemento,
    string? Bairro,
    string? Cidade,
    string? Uf);

public record TutorResumoResponse(
    int Id,
    string Nome,
    string Cpf,
    string Telefone,
    string? Email,
    string? Cidade,
    string? Uf,
    bool Ativo,
    int QuantidadeAnimais);

public record TutorResponse(
    int Id,
    string Nome,
    string Cpf,
    string Telefone,
    string? Email,
    string? Cep,
    string? Logradouro,
    string? Numero,
    string? Complemento,
    string? Bairro,
    string? Cidade,
    string? Uf,
    bool Ativo,
    DateTime DataCriacao,
    IReadOnlyList<AnimalResumoResponse> Animais,
    // Área do tutor: o responsável tem login (perfil Tutor), com o e-mail do cadastro.
    bool PossuiAcesso,
    // LGPD: preenchida quando os dados pessoais foram anonimizados.
    DateTime? DataAnonimizacao);

// Cria o acesso do responsável à área do tutor ou redefine a senha dele. O login é o e-mail do cadastro.
public record DefinirAcessoTutorRequest(string Senha);
