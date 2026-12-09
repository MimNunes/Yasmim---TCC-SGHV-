using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class ReceituarioConfiguration : IEntityTypeConfiguration<Receituario>
{
    public const int TamanhoOrientacoes = 2000;

    public void Configure(EntityTypeBuilder<Receituario> builder)
    {
        builder.ToTable("Receituarios");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.DataEmissao).IsRequired();
        builder.Property(r => r.Orientacoes).HasMaxLength(TamanhoOrientacoes);

        // Restrict: receita emitida é documento clínico e não é excluída.
        builder.HasOne(r => r.Prontuario).WithMany(p => p.Receituarios)
            .HasForeignKey(r => r.ProntuarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(r => r.Veterinario).WithMany()
            .HasForeignKey(r => r.VeterinarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(r => r.Itens).WithOne(i => i.Receituario)
            .HasForeignKey(i => i.ReceituarioId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class ItemReceituarioConfiguration : IEntityTypeConfiguration<ItemReceituario>
{
    public const int TamanhoMedicamento = 200;
    public const int TamanhoPosologia = 1000;

    public void Configure(EntityTypeBuilder<ItemReceituario> builder)
    {
        builder.ToTable("ItensReceituario");
        builder.HasKey(i => i.Id);
        builder.Property(i => i.Medicamento).HasMaxLength(TamanhoMedicamento).IsRequired();
        builder.Property(i => i.Posologia).HasMaxLength(TamanhoPosologia).IsRequired();
        builder.Property(i => i.QuantidadeDispensada).HasPrecision(12, 2);
        builder.HasOne(i => i.ItemEstoque).WithMany()
            .HasForeignKey(i => i.ItemEstoqueId).OnDelete(DeleteBehavior.Restrict);
    }
}
