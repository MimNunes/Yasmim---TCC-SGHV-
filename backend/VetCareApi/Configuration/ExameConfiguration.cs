using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class ExameConfiguration : IEntityTypeConfiguration<Exame>
{
    public const int TamanhoTipo = 120;
    public const int TamanhoHipotese = 500;
    public const int TamanhoObservacoes = 1000;
    public const int TamanhoLaudo = 4000;
    public const int TamanhoInterpretacao = 2000;
    public const int TamanhoMotivoCancelamento = 500;

    public void Configure(EntityTypeBuilder<Exame> builder)
    {
        builder.ToTable("Exames");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Tipo).HasMaxLength(TamanhoTipo).IsRequired();
        builder.Property(e => e.HipoteseDiagnostica).HasMaxLength(TamanhoHipotese);
        builder.Property(e => e.ObservacoesLaboratorio).HasMaxLength(TamanhoObservacoes);
        builder.Property(e => e.Laudo).HasMaxLength(TamanhoLaudo);
        builder.Property(e => e.Interpretacao).HasMaxLength(TamanhoInterpretacao);
        builder.Property(e => e.MotivoCancelamento).HasMaxLength(TamanhoMotivoCancelamento);
        builder.Property(e => e.DataSolicitacao).IsRequired();

        // Listagem por status e por paciente, sempre da solicitação mais recente para a mais antiga.
        builder.HasIndex(e => new { e.Status, e.DataSolicitacao });
        builder.HasIndex(e => new { e.AnimalId, e.DataSolicitacao });

        // Restrict em tudo: exame é histórico clínico (CFMV, RN19) e o SQL Server recusa cascatas múltiplas.
        builder.HasOne(e => e.Animal).WithMany().HasForeignKey(e => e.AnimalId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.Prontuario).WithMany(p => p.Exames)
            .HasForeignKey(e => e.ProntuarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.VeterinarioSolicitante).WithMany()
            .HasForeignKey(e => e.VeterinarioSolicitanteId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.InterpretadoPor).WithMany()
            .HasForeignKey(e => e.InterpretadoPorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.ResultadoRegistradoPor).WithMany()
            .HasForeignKey(e => e.ResultadoRegistradoPorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.CanceladoPor).WithMany()
            .HasForeignKey(e => e.CanceladoPorId).OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(e => e.Parametros).WithOne(p => p.Exame)
            .HasForeignKey(p => p.ExameId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(e => e.Arquivos).WithOne(a => a.Exame)
            .HasForeignKey(a => a.ExameId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class ParametroExameConfiguration : IEntityTypeConfiguration<ParametroExame>
{
    public const int TamanhoNome = 100;
    public const int TamanhoResultado = 60;
    public const int TamanhoReferencia = 100;

    public void Configure(EntityTypeBuilder<ParametroExame> builder)
    {
        builder.ToTable("ParametrosExame");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Nome).HasMaxLength(TamanhoNome).IsRequired();
        builder.Property(p => p.Resultado).HasMaxLength(TamanhoResultado).IsRequired();
        builder.Property(p => p.Referencia).HasMaxLength(TamanhoReferencia);
    }
}

public class ArquivoExameConfiguration : IEntityTypeConfiguration<ArquivoExame>
{
    public void Configure(EntityTypeBuilder<ArquivoExame> builder)
    {
        builder.ToTable("ArquivosExame");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.NomeOriginal).HasMaxLength(255).IsRequired();
        builder.Property(a => a.NomeArmazenado).HasMaxLength(100).IsRequired();
        builder.HasIndex(a => a.NomeArmazenado).IsUnique();
        builder.Property(a => a.TipoConteudo).HasMaxLength(100).IsRequired();
        builder.HasOne(a => a.EnviadoPor).WithMany()
            .HasForeignKey(a => a.EnviadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}
