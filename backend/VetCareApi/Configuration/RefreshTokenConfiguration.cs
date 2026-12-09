using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.HasKey(t => t.Id);

        // SHA-256 em Base64 tem 44 caracteres.
        builder.Property(t => t.TokenHash).HasMaxLength(44).IsRequired();
        builder.HasIndex(t => t.TokenHash).IsUnique();

        // Usuários nunca são excluídos (RN19), mas tokens não têm valor histórico: cascata é segura.
        builder.HasOne(t => t.Usuario)
            .WithMany(u => u.RefreshTokens)
            .HasForeignKey(t => t.UsuarioId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
