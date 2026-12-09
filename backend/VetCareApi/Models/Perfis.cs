namespace VetCareApi.Models;

// Perfis de acesso (RF10, RN18). São os nomes das roles do Identity.
public static class Perfis
{
    public const string Administrador = "Administrador";
    public const string Veterinario = "Veterinario";
    public const string Atendente = "Atendente";
    public const string Tutor = "Tutor";

    public const string Funcionarios = $"{Administrador},{Veterinario},{Atendente}";

    // RF07: cadastro de itens e entradas no estoque.
    public const string GestaoEstoque = $"{Administrador},{Atendente}";

    // RF08: módulo Financeiro (MODULOS_DO_PERFIL); desconto só do administrador (RN17).
    public const string GestaoFinanceira = $"{Administrador},{Atendente}";

    // Área do tutor: o atendente (ou o administrador) cria o acesso do responsável.
    public const string AcessoTutor = $"{Administrador},{Atendente}";

    // LGPD: exportação a pedido na recepção e anonimização dos dados do tutor.
    public const string DadosPessoais = Administrador;

    public static readonly string[] Todos = [Administrador, Veterinario, Atendente, Tutor];
}
