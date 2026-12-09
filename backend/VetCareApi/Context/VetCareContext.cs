using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using VetCareApi.Models;

namespace VetCareApi.Context;

// Sem lógica aqui: o mapeamento de cada entidade fica em Configuration/.
public class VetCareContext(DbContextOptions<VetCareContext> options)
    : IdentityDbContext<Usuario, IdentityRole<int>, int>(options)
{
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Tutor> Tutores => Set<Tutor>();
    public DbSet<Animal> Animais => Set<Animal>();
    public DbSet<Funcionario> Funcionarios => Set<Funcionario>();
    public DbSet<Consulta> Consultas => Set<Consulta>();
    public DbSet<Prontuario> Prontuarios => Set<Prontuario>();
    public DbSet<AditamentoProntuario> AditamentosProntuario => Set<AditamentoProntuario>();
    public DbSet<Exame> Exames => Set<Exame>();
    public DbSet<ParametroExame> ParametrosExame => Set<ParametroExame>();
    public DbSet<ArquivoExame> ArquivosExame => Set<ArquivoExame>();
    public DbSet<ItemEstoque> ItensEstoque => Set<ItemEstoque>();
    public DbSet<LoteEstoque> LotesEstoque => Set<LoteEstoque>();
    public DbSet<MovimentacaoEstoque> MovimentacoesEstoque => Set<MovimentacaoEstoque>();
    public DbSet<Receituario> Receituarios => Set<Receituario>();
    public DbSet<ItemReceituario> ItensReceituario => Set<ItemReceituario>();
    public DbSet<Vacinacao> Vacinacoes => Set<Vacinacao>();
    public DbSet<Leito> Leitos => Set<Leito>();
    public DbSet<Internacao> Internacoes => Set<Internacao>();
    public DbSet<PrecoAtendimento> PrecosAtendimento => Set<PrecoAtendimento>();
    public DbSet<Cobranca> Cobrancas => Set<Cobranca>();
    public DbSet<ItemCobranca> ItensCobranca => Set<ItemCobranca>();
    public DbSet<Pagamento> Pagamentos => Set<Pagamento>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(VetCareContext).Assembly);
    }

    // O datetime2 do SQL Server não guarda fuso: sem isto, datas lidas voltam com Kind=Unspecified,
    // são serializadas sem o "Z" e o front-end as interpreta como horário local (erro de 3 h).
    // Convenção do projeto: todo DateTime é gravado em UTC.
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<DateTimeUtcConverter>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<DateTimeUtcConverter>();
    }

    private sealed class DateTimeUtcConverter() : ValueConverter<DateTime, DateTime>(
        valor => valor.Kind == DateTimeKind.Utc ? valor : valor.ToUniversalTime(),
        valor => DateTime.SpecifyKind(valor, DateTimeKind.Utc));
}
