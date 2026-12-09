using VetCareApi.Models.Enums;

namespace VetCareApi.Models;

// Membro da equipe (classe Funcionário do diagrama). RF09.
// Nome, CPF, e-mail e situação (Ativo, RN19) ficam no Usuario: são os dados de acesso ao sistema.
// O perfil de acesso (RF10) é a role do Identity — não é duplicado aqui.
public class Funcionario
{
    public int Id { get; set; }

    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;

    // Dados pessoais complementares
    public string? Rg { get; set; }
    public DateOnly? DataNascimento { get; set; }
    public SexoPessoa? Sexo { get; set; }

    // Dados profissionais
    public string Cargo { get; set; } = string.Empty;
    public string? Departamento { get; set; }
    public TipoContrato? TipoContrato { get; set; }
    public DateOnly DataAdmissao { get; set; }
    public decimal? Salario { get; set; }
    public int? CargaHoraria { get; set; } // horas semanais

    // Veterinário: CRMV obrigatório para o perfil Veterinario (RN07 depende dele).
    public string? Crmv { get; set; }
    public string? Especialidade { get; set; }
    public bool AtendeCirurgia { get; set; }

    // Contato e endereço
    public string Telefone { get; set; } = string.Empty;
    public string? Cep { get; set; }
    public string? Cidade { get; set; }
    public string? Uf { get; set; }

    public DateTime DataCriacao { get; set; }
}
