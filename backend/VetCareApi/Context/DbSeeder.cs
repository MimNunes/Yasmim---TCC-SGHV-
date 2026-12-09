using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VetCareApi.Models;

namespace VetCareApi.Context;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var provider = scope.ServiceProvider;

        var roleManager = provider.GetRequiredService<RoleManager<IdentityRole<int>>>();
        foreach (var perfil in Perfis.Todos)
        {
            if (!await roleManager.RoleExistsAsync(perfil))
                await roleManager.CreateAsync(new IdentityRole<int>(perfil));
        }

        if (provider.GetRequiredService<IHostEnvironment>().IsDevelopment())
        {
            await SeedAdministradorDevAsync(provider);
            await SeedPrecosDevAsync(provider);
        }
    }

    // RN15: preços de exemplo para demonstração, só em Development e só com a tabela vazia.
    // Em produção, o administrador cadastra os valores da clínica (tela Financeiro > Preços).
    private static async Task SeedPrecosDevAsync(IServiceProvider provider)
    {
        var context = provider.GetRequiredService<VetCareContext>();
        if (await context.PrecosAtendimento.AnyAsync()) return;
        context.PrecosAtendimento.AddRange(
            new PrecoAtendimento { TipoConsulta = Models.Enums.TipoConsulta.Consulta, Valor = 150 },
            new PrecoAtendimento { TipoConsulta = Models.Enums.TipoConsulta.Retorno, Valor = 80 },
            new PrecoAtendimento { TipoConsulta = Models.Enums.TipoConsulta.Vacinacao, Valor = 90 },
            new PrecoAtendimento { TipoConsulta = Models.Enums.TipoConsulta.Cirurgia, Valor = 800 },
            new PrecoAtendimento { TipoConsulta = Models.Enums.TipoConsulta.Emergencia, Valor = 250 });
        await context.SaveChangesAsync();
    }

    // Administrador apenas para desenvolvimento. Os dados vêm de User Secrets (seção SeedAdmin),
    // para que nenhuma credencial fique no código ou no repositório.
    private static async Task SeedAdministradorDevAsync(IServiceProvider provider)
    {
        var config = provider.GetRequiredService<IConfiguration>().GetSection("SeedAdmin");
        var logger = provider.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DbSeeder));

        var email = config["Email"];
        var senha = config["Senha"];
        var cpf = config["Cpf"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(senha) || string.IsNullOrWhiteSpace(cpf))
        {
            logger.LogWarning("SeedAdmin não configurado em User Secrets; administrador de desenvolvimento não criado.");
            return;
        }

        var userManager = provider.GetRequiredService<UserManager<Usuario>>();
        var existente = await userManager.FindByEmailAsync(email);
        if (existente is not null)
        {
            await GarantirFuncionarioAsync(provider, existente.Id, config);
            return;
        }

        var admin = new Usuario
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            Nome = config["Nome"] ?? "Administrador",
            Cpf = cpf,
            DataCriacao = DateTime.UtcNow
        };

        var resultado = await userManager.CreateAsync(admin, senha);
        if (!resultado.Succeeded)
        {
            logger.LogError("Falha ao criar administrador de desenvolvimento: {Erros}",
                string.Join("; ", resultado.Errors.Select(e => e.Description)));
            return;
        }

        await userManager.AddToRoleAsync(admin, Perfis.Administrador);
        await GarantirFuncionarioAsync(provider, admin.Id, config);
    }

    // O administrador também é um funcionário (aparece na lista da equipe e pode ser editado).
    private static async Task GarantirFuncionarioAsync(IServiceProvider provider, int usuarioId, IConfigurationSection config)
    {
        var context = provider.GetRequiredService<VetCareContext>();
        if (await context.Funcionarios.AnyAsync(f => f.UsuarioId == usuarioId)) return;

        context.Funcionarios.Add(new Funcionario
        {
            UsuarioId = usuarioId,
            Cargo = "Administrador",
            DataAdmissao = DateOnly.FromDateTime(DateTime.Today),
            // Telefone fictício de desenvolvimento; pode ser corrigido pela tela de funcionários.
            Telefone = config["Telefone"] ?? "27999999999",
            DataCriacao = DateTime.UtcNow
        });
        await context.SaveChangesAsync();
    }
}
