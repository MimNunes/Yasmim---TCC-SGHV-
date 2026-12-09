using Microsoft.AspNetCore.Identity;

namespace VetCareApi.Models;

// Conta de acesso ao sistema (classe Usuario do diagrama de classes).
// Funcionario e Tutor serão entidades próprias ligadas 1:1 a esta, em vez de herança de tabela,
// porque o tutor pode ser cadastrado sem login (Tutor.UsuarioId é anulável).
public class Usuario : IdentityUser<int>
{
    public string Nome { get; set; } = string.Empty;

    // Somente dígitos (11 caracteres).
    public string Cpf { get; set; } = string.Empty;

    // RN19: a inativação preserva o histórico; usuário inativo não autentica nem renova token.
    public bool Ativo { get; set; } = true;

    public DateTime DataCriacao { get; set; }

    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}
