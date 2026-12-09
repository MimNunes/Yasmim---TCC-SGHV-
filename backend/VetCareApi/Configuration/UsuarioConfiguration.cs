using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> builder)
    {
        builder.Property(u => u.Nome).HasMaxLength(150).IsRequired();

        builder.Property(u => u.Cpf).HasMaxLength(11).IsFixedLength().IsRequired();
        builder.HasIndex(u => u.Cpf).IsUnique();

        builder.Property(u => u.Ativo).HasDefaultValue(true);
        builder.Property(u => u.DataCriacao).IsRequired();
    }
}
