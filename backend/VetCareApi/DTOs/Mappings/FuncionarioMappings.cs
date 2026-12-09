using VetCareApi.DTOs.Funcionarios;
using VetCareApi.Models;
using VetCareApi.Utils;

namespace VetCareApi.DTOs.Mappings;

public static class FuncionarioMappings
{
    // Exige Usuario carregado; o perfil vem da role do Identity.
    public static FuncionarioResumoResponse ToResumo(this Funcionario f, string perfil) =>
        new(f.Id, f.Usuario.Nome, f.Usuario.Email ?? string.Empty, f.Cargo, perfil, f.Crmv, f.Especialidade,
            f.Telefone, f.Usuario.Ativo);

    public static FuncionarioResponse ToResponse(this Funcionario f, string perfil) =>
        new(f.Id, f.UsuarioId, f.Usuario.Nome, f.Usuario.Cpf, f.Rg, f.DataNascimento, f.Sexo, f.Cargo,
            f.Departamento, f.TipoContrato, f.DataAdmissao, f.Salario, f.CargaHoraria, f.Crmv, f.Especialidade,
            f.AtendeCirurgia, f.Telefone, f.Usuario.Email ?? string.Empty, f.Cep, f.Cidade, f.Uf, perfil,
            f.Usuario.Ativo, f.DataCriacao);

    public static VeterinarioResponse ToVeterinario(this Funcionario f) =>
        new(f.Id, f.Usuario.Nome, f.Crmv, f.Especialidade);

    public static Usuario ToUsuario(this CriarFuncionarioRequest r, DateTime dataCriacao)
    {
        var email = NormalizarEmail(r.Email);
        return new Usuario
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            Nome = r.Nome.Trim(),
            Cpf = Documentos.SomenteDigitos(r.Cpf),
            DataCriacao = dataCriacao
        };
    }

    public static Funcionario ToEntity(this SalvarFuncionarioRequest r, int usuarioId, DateTime dataCriacao)
    {
        var funcionario = new Funcionario { UsuarioId = usuarioId, DataCriacao = dataCriacao };
        r.AplicarEm(funcionario);
        return funcionario;
    }

    // Só os dados do Funcionario. Nome, CPF e e-mail (do Usuario) são tratados pelo service via UserManager.
    public static void AplicarEm(this SalvarFuncionarioRequest r, Funcionario f)
    {
        f.Rg = Normalizar(r.Rg);
        f.DataNascimento = r.DataNascimento;
        f.Sexo = r.Sexo;
        f.Cargo = r.Cargo.Trim();
        f.Departamento = Normalizar(r.Departamento);
        f.TipoContrato = r.TipoContrato;
        f.DataAdmissao = r.DataAdmissao!.Value;
        f.Salario = r.Salario;
        f.CargaHoraria = r.CargaHoraria;
        f.Crmv = NormalizarCrmv(r.Crmv);
        f.Especialidade = Normalizar(r.Especialidade);
        f.AtendeCirurgia = r.AtendeCirurgia;
        f.Telefone = Documentos.SomenteDigitos(r.Telefone);
        f.Cep = Normalizar(Documentos.SomenteDigitos(r.Cep));
        f.Cidade = Normalizar(r.Cidade);
        f.Uf = Normalizar(r.Uf)?.ToUpperInvariant();
    }

    public static string NormalizarEmail(string email) => email.Trim().ToLowerInvariant();

    // "crmv-es12345", "CRMV ES 12345" → "CRMV-ES 12345": uma grafia só, para a unicidade funcionar.
    // Recebe valores já aprovados pelo validador (CRMV + UF + número).
    public static string? NormalizarCrmv(string? crmv)
    {
        if (string.IsNullOrWhiteSpace(crmv)) return null;
        var limpo = new string(crmv.ToUpperInvariant().Where(char.IsLetterOrDigit).ToArray()); // CRMVES12345
        return $"CRMV-{limpo[4..6]} {limpo[6..]}";
    }

    private static string? Normalizar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();
}
