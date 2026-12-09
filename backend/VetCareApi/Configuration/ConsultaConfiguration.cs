using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class ConsultaConfiguration : IEntityTypeConfiguration<Consulta>
{
    public void Configure(EntityTypeBuilder<Consulta> builder)
    {
        builder.ToTable("Consultas");
        builder.HasKey(c => c.Id);
        builder.Ignore(c => c.Fim);
        builder.Ignore(c => c.PodeSerAlterada);

        builder.Property(c => c.DataHora).IsRequired();
        builder.Property(c => c.DuracaoMinutos).HasDefaultValue(Consulta.DuracaoPadraoMinutos);
        builder.Property(c => c.Motivo).HasMaxLength(500);
        builder.Property(c => c.Observacoes).HasMaxLength(2000);
        builder.Property(c => c.MotivoCancelamento).HasMaxLength(500);

        // Consulta de conflito (RN04) e visão da agenda filtram por veterinário e período.
        builder.HasIndex(c => new { c.VeterinarioId, c.DataHora });
        builder.HasIndex(c => c.DataHora);

        // Restrict em tudo: consultas são histórico clínico e nada é excluído (RN19).
        builder.HasOne(c => c.Animal).WithMany().HasForeignKey(c => c.AnimalId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(c => c.Veterinario).WithMany().HasForeignKey(c => c.VeterinarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(c => c.AgendadoPor).WithMany().HasForeignKey(c => c.AgendadoPorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(c => c.CanceladoPor).WithMany().HasForeignKey(c => c.CanceladoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}
