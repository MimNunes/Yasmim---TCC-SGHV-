using VetCareApi.DTOs.Comum;
using VetCareApi.Models.Enums;

namespace VetCareApi.DTOs.Funcionarios;

public class ListarFuncionariosQuery : FiltroPaginado
{
    // Filtra por perfil de acesso (ex.: "Veterinario" para a lista de veterinários).
    public string? Perfil { get; set; }
}

// Edição. CPF, telefone e CEP aceitam máscara; são gravados só com dígitos.
public class SalvarFuncionarioRequest
{
    public string Nome { get; init; } = string.Empty;
    public string Cpf { get; init; } = string.Empty;
    public string? Rg { get; init; }
    public DateOnly? DataNascimento { get; init; }
    public SexoPessoa? Sexo { get; init; }

    public string Cargo { get; init; } = string.Empty;
    public string? Departamento { get; init; }
    public TipoContrato? TipoContrato { get; init; }
    public DateOnly? DataAdmissao { get; init; }
    public decimal? Salario { get; init; }
    public int? CargaHoraria { get; init; }
    public string? Crmv { get; init; }
    public string? Especialidade { get; init; }
    public bool AtendeCirurgia { get; init; }

    public string Telefone { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string? Cep { get; init; }
    public string? Cidade { get; init; }
    public string? Uf { get; init; }

    // Perfil de acesso (RF10): Administrador, Veterinario ou Atendente.
    public string Perfil { get; init; } = string.Empty;
}

// Cadastro: os mesmos dados + a senha inicial (credenciais de acesso do RF09).
public class CriarFuncionarioRequest : SalvarFuncionarioRequest
{
    public string Senha { get; init; } = string.Empty;
}

public record RedefinirSenhaRequest(string NovaSenha);

public record FuncionarioResumoResponse(
    int Id,
    string Nome,
    string Email,
    string Cargo,
    string Perfil,
    string? Crmv,
    string? Especialidade,
    string Telefone,
    bool Ativo);

public record FuncionarioResponse(
    int Id,
    int UsuarioId,
    string Nome,
    string Cpf,
    string? Rg,
    DateOnly? DataNascimento,
    SexoPessoa? Sexo,
    string Cargo,
    string? Departamento,
    TipoContrato? TipoContrato,
    DateOnly DataAdmissao,
    decimal? Salario,
    int? CargaHoraria,
    string? Crmv,
    string? Especialidade,
    bool AtendeCirurgia,
    string Telefone,
    string Email,
    string? Cep,
    string? Cidade,
    string? Uf,
    string Perfil,
    bool Ativo,
    DateTime DataCriacao);

// Lista enxuta para seleção (ex.: veterinário responsável na agenda). Sem dados pessoais.
public record VeterinarioResponse(int Id, string Nome, string? Crmv, string? Especialidade);
