using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class VacinacaoConfiguration : IEntityTypeConfiguration<Vacinacao>
{
    public const int TamanhoImunobiologico = 150;
    public const int TamanhoLote = 50;
    public const int TamanhoObservacoes = 500;

    public void Configure(EntityTypeBuilder<Vacinacao> builder)
    {
        builder.ToTable("Vacinacoes");
        builder.HasKey(v => v.Id);
        builder.Property(v => v.Imunobiologico).HasMaxLength(TamanhoImunobiologico).IsRequired();
        builder.Property(v => v.Lote).HasMaxLength(TamanhoLote).IsRequired();
        builder.Property(v => v.Observacoes).HasMaxLength(TamanhoObservacoes);

        // Carteira do animal e alerta de reforços (RN21).
        builder.HasIndex(v => new { v.AnimalId, v.Imunobiologico, v.DataAplicacao });
        builder.HasIndex(v => v.DataReforco);

        // Restrict: a carteira é histórico clínico.
        builder.HasOne(v => v.Animal).WithMany(a => a.Vacinacoes).HasForeignKey(v => v.AnimalId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(v => v.Veterinario).WithMany()
            .HasForeignKey(v => v.VeterinarioId).OnDelete(DeleteBehavior.Restrict);
    }
}
