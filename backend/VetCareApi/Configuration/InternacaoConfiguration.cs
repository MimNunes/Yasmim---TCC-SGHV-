using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class LeitoConfiguration : IEntityTypeConfiguration<Leito>
{
    public const int TamanhoIdentificacao = 50;

    public void Configure(EntityTypeBuilder<Leito> builder)
    {
        builder.ToTable("Leitos");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Identificacao).HasMaxLength(TamanhoIdentificacao).IsRequired();
        builder.HasIndex(l => l.Identificacao).IsUnique();
    }
}

public class InternacaoConfiguration : IEntityTypeConfiguration<Internacao>
{
    public const int TamanhoMotivo = 1000;
    public const int TamanhoResumoAlta = 2000;

    public void Configure(EntityTypeBuilder<Internacao> builder)
    {
        builder.ToTable("Internacoes");
        builder.HasKey(i => i.Id);
        builder.Ignore(i => i.Ativa);
        builder.Property(i => i.Motivo).HasMaxLength(TamanhoMotivo).IsRequired();
        builder.Property(i => i.ResumoAlta).HasMaxLength(TamanhoResumoAlta);

        // RN10: no máximo uma internação ativa por leito — última barreira no banco, além da checagem
        // no serviço (transação serializável). O mesmo vale para o animal: não fica em dois leitos.
        builder.HasIndex(i => i.LeitoId).IsUnique().HasFilter("[DataSaida] IS NULL")
            .HasDatabaseName("IX_Internacoes_LeitoAtivo");
        builder.HasIndex(i => i.AnimalId).IsUnique().HasFilter("[DataSaida] IS NULL")
            .HasDatabaseName("IX_Internacoes_AnimalAtivo");

        builder.HasOne(i => i.Leito).WithMany(l => l.Internacoes)
            .HasForeignKey(i => i.LeitoId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(i => i.Animal).WithMany()
            .HasForeignKey(i => i.AnimalId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(i => i.Veterinario).WithMany()
            .HasForeignKey(i => i.VeterinarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(i => i.VeterinarioAlta).WithMany()
            .HasForeignKey(i => i.VeterinarioAltaId).OnDelete(DeleteBehavior.Restrict);
    }
}
