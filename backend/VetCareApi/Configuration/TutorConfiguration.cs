using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class TutorConfiguration : IEntityTypeConfiguration<Tutor>
{
    public void Configure(EntityTypeBuilder<Tutor> builder)
    {
        builder.ToTable("Tutores");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Nome).HasMaxLength(150).IsRequired();
        builder.HasIndex(t => t.Nome);

        // RN02: o índice único é a última barreira; o service checa antes para dar uma mensagem clara.
        builder.Property(t => t.Cpf).HasMaxLength(11).IsFixedLength().IsRequired();
        builder.HasIndex(t => t.Cpf).IsUnique();

        builder.Property(t => t.Telefone).HasMaxLength(11).IsRequired();
        builder.Property(t => t.Email).HasMaxLength(256);

        builder.Property(t => t.Cep).HasMaxLength(8).IsFixedLength();
        builder.Property(t => t.Logradouro).HasMaxLength(150);
        builder.Property(t => t.Numero).HasMaxLength(10);
        builder.Property(t => t.Complemento).HasMaxLength(60);
        builder.Property(t => t.Bairro).HasMaxLength(80);
        builder.Property(t => t.Cidade).HasMaxLength(80);
        builder.Property(t => t.Uf).HasMaxLength(2).IsFixedLength();

        builder.Property(t => t.Ativo).HasDefaultValue(true);

        builder.HasOne(t => t.Usuario)
            .WithOne()
            .HasForeignKey<Tutor>(t => t.UsuarioId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(t => t.UsuarioId).IsUnique().HasFilter("[UsuarioId] IS NOT NULL");
    }
}
