namespace VetCareApi.Models;

// Responsável pelo animal (classe Tutor do diagrama; "Responsável" nos protótipos). RF02.
public class Tutor
{
    public int Id { get; set; }

    // RN03: nome, CPF e telefone são obrigatórios.
    public string Nome { get; set; } = string.Empty;

    // RN02: único no sistema. Somente dígitos.
    public string Cpf { get; set; } = string.Empty;

    // Somente dígitos (DDD + número).
    public string Telefone { get; set; } = string.Empty;
    public string? Email { get; set; }

    public string? Cep { get; set; }
    public string? Logradouro { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public string? Cidade { get; set; }
    public string? Uf { get; set; }

    // Inativação em vez de exclusão: preserva o histórico clínico dos animais.
    public bool Ativo { get; set; } = true;
    public DateTime DataCriacao { get; set; }

    // LGPD (art. 18, VI): data em que os dados pessoais foram eliminados por anonimização, a pedido do titular.
    // O cadastro fica sem nome, CPF, contato e endereço; o histórico clínico e financeiro é mantido
    // por obrigação legal (art. 16, I). Um cadastro anonimizado não pode ser editado nem reativado.
    public DateTime? DataAnonimizacao { get; set; }

    // Login opcional do tutor (perfil Tutor). Nulo enquanto ele não tiver acesso ao sistema.
    public int? UsuarioId { get; set; }
    public Usuario? Usuario { get; set; }

    public ICollection<Animal> Animais { get; set; } = [];
}
