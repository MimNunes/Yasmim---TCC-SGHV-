using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class ProntuarioConfiguration : IEntityTypeConfiguration<Prontuario>
{
    public const int TamanhoCampoClinico = 4000;

    public void Configure(EntityTypeBuilder<Prontuario> builder)
    {
        builder.ToTable("Prontuarios");
        builder.HasKey(p => p.Id);
        builder.Ignore(p => p.Encerrado);

        builder.Property(p => p.DataAbertura).IsRequired();
        builder.Property(p => p.Anamnese).HasMaxLength(TamanhoCampoClinico);
        builder.Property(p => p.Diagnostico).HasMaxLength(TamanhoCampoClinico);
        builder.Property(p => p.EvolucaoClinica).HasMaxLength(TamanhoCampoClinico);
        builder.Property(p => p.Tratamento).HasMaxLength(TamanhoCampoClinico);

        // Um prontuário por consulta: o índice único barra dois "iniciar atendimento" simultâneos.
        builder.HasOne(p => p.Consulta).WithOne(c => c.Prontuario)
            .HasForeignKey<Prontuario>(p => p.ConsultaId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(p => p.RetornoConsulta).WithMany()
            .HasForeignKey(p => p.RetornoConsultaId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(p => p.Veterinario).WithMany()
            .HasForeignKey(p => p.VeterinarioId).OnDelete(DeleteBehavior.Restrict);

        // Restrict: prontuário é histórico clínico e nunca é excluído (CFMV, RN19).
        builder.HasMany(p => p.Aditamentos).WithOne(a => a.Prontuario)
            .HasForeignKey(a => a.ProntuarioId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class AditamentoProntuarioConfiguration : IEntityTypeConfiguration<AditamentoProntuario>
{
    public const int TamanhoTexto = 2000;

    public void Configure(EntityTypeBuilder<AditamentoProntuario> builder)
    {
        builder.ToTable("AditamentosProntuario");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Texto).HasMaxLength(TamanhoTexto).IsRequired();
        builder.Property(a => a.DataRegistro).IsRequired();
        builder.HasOne(a => a.Veterinario).WithMany()
            .HasForeignKey(a => a.VeterinarioId).OnDelete(DeleteBehavior.Restrict);
    }
}
