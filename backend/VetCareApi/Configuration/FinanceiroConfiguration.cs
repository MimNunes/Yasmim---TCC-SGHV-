using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class PrecoAtendimentoConfiguration : IEntityTypeConfiguration<PrecoAtendimento>
{
    public void Configure(EntityTypeBuilder<PrecoAtendimento> builder)
    {
        builder.ToTable("PrecosAtendimento");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Valor).HasPrecision(12, 2);
        builder.HasIndex(p => p.TipoConsulta).IsUnique();
    }
}

public class CobrancaConfiguration : IEntityTypeConfiguration<Cobranca>
{
    public const int TamanhoDescricao = 200;
    public const int TamanhoMotivoDesconto = 300;

    public void Configure(EntityTypeBuilder<Cobranca> builder)
    {
        builder.ToTable("Cobrancas");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Descricao).HasMaxLength(TamanhoDescricao).IsRequired();
        builder.Property(c => c.Desconto).HasPrecision(12, 2);
        builder.Property(c => c.MotivoDesconto).HasMaxLength(TamanhoMotivoDesconto);

        // RN15: uma cobrança por atendimento — barra duas cobranças se o encerramento for repetido.
        builder.HasIndex(c => c.ProntuarioId).IsUnique().HasFilter("[ProntuarioId] IS NOT NULL");
        builder.HasIndex(c => c.DataCriacao);

        // Restrict: cobranças e pagamentos são registros financeiros e não são excluídos.
        builder.HasOne(c => c.Tutor).WithMany().HasForeignKey(c => c.TutorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(c => c.Animal).WithMany().HasForeignKey(c => c.AnimalId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(c => c.Prontuario).WithMany()
            .HasForeignKey(c => c.ProntuarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(c => c.DescontoConcedidoPor).WithMany()
            .HasForeignKey(c => c.DescontoConcedidoPorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(c => c.Itens).WithOne(i => i.Cobranca)
            .HasForeignKey(i => i.CobrancaId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(c => c.Pagamentos).WithOne(p => p.Cobranca)
            .HasForeignKey(p => p.CobrancaId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class ItemCobrancaConfiguration : IEntityTypeConfiguration<ItemCobranca>
{
    public const int TamanhoDescricao = 200;

    public void Configure(EntityTypeBuilder<ItemCobranca> builder)
    {
        builder.ToTable("ItensCobranca");
        builder.HasKey(i => i.Id);
        builder.Property(i => i.Descricao).HasMaxLength(TamanhoDescricao).IsRequired();
        builder.Property(i => i.Quantidade).HasPrecision(12, 2);
        builder.Property(i => i.ValorUnitario).HasPrecision(12, 2);
    }
}

public class PagamentoConfiguration : IEntityTypeConfiguration<Pagamento>
{
    public void Configure(EntityTypeBuilder<Pagamento> builder)
    {
        builder.ToTable("Pagamentos");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Valor).HasPrecision(12, 2);
        builder.HasIndex(p => p.Data);
        builder.HasOne(p => p.RegistradoPor).WithMany()
            .HasForeignKey(p => p.RegistradoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}
