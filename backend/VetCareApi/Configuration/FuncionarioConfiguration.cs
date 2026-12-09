using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class FuncionarioConfiguration : IEntityTypeConfiguration<Funcionario>
{
    public void Configure(EntityTypeBuilder<Funcionario> builder)
    {
        builder.ToTable("Funcionarios");
        builder.HasKey(f => f.Id);

        // 1:1 com Usuario. Restrict: usuários nunca são excluídos (RN19).
        builder.HasOne(f => f.Usuario)
            .WithOne()
            .HasForeignKey<Funcionario>(f => f.UsuarioId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(f => f.UsuarioId).IsUnique();

        builder.Property(f => f.Rg).HasMaxLength(20);
        builder.Property(f => f.Cargo).HasMaxLength(60).IsRequired();
        builder.Property(f => f.Departamento).HasMaxLength(60);
        builder.Property(f => f.DataAdmissao).IsRequired();
        builder.Property(f => f.Salario).HasPrecision(10, 2);

        builder.Property(f => f.Crmv).HasMaxLength(20);
        builder.HasIndex(f => f.Crmv).IsUnique().HasFilter("[Crmv] IS NOT NULL");
        builder.Property(f => f.Especialidade).HasMaxLength(100);

        builder.Property(f => f.Telefone).HasMaxLength(11).IsRequired();
        builder.Property(f => f.Cep).HasMaxLength(8).IsFixedLength();
        builder.Property(f => f.Cidade).HasMaxLength(80);
        builder.Property(f => f.Uf).HasMaxLength(2).IsFixedLength();
    }
}
