using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class AnimalConfiguration : IEntityTypeConfiguration<Animal>
{
    public void Configure(EntityTypeBuilder<Animal> builder)
    {
        builder.ToTable("Animais");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Nome).HasMaxLength(100).IsRequired();
        builder.HasIndex(a => a.Nome);
        builder.Property(a => a.Especie).HasMaxLength(50).IsRequired();
        builder.Property(a => a.Raca).HasMaxLength(80);
        builder.Property(a => a.Sexo).IsRequired();
        builder.Property(a => a.DataNascimento).IsRequired();
        builder.Property(a => a.Peso).HasPrecision(6, 2);

        builder.Property(a => a.Microchip).HasMaxLength(20);
        builder.HasIndex(a => a.Microchip).IsUnique().HasFilter("[Microchip] IS NOT NULL");

        builder.Property(a => a.Alergias).HasMaxLength(500);
        builder.Property(a => a.ObservacoesClinicas).HasMaxLength(2000);
        builder.Property(a => a.Ativo).HasDefaultValue(true);

        // RN01: FK obrigatória. Restrict: um tutor nunca é apagado levando o histórico dos animais.
        builder.HasOne(a => a.Tutor)
            .WithMany(t => t.Animais)
            .HasForeignKey(a => a.TutorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
