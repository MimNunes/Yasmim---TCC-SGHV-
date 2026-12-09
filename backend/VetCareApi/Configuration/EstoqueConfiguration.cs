using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VetCareApi.Models;

namespace VetCareApi.Configuration;

public class ItemEstoqueConfiguration : IEntityTypeConfiguration<ItemEstoque>
{
    public const int TamanhoNome = 150;
    public const int TamanhoPrincipioAtivo = 150;
    public const int TamanhoConcentracao = 50;
    public const int TamanhoUnidade = 30;
    public const int TamanhoObservacoes = 1000;

    public void Configure(EntityTypeBuilder<ItemEstoque> builder)
    {
        builder.ToTable("ItensEstoque");
        builder.HasKey(i => i.Id);

        builder.Property(i => i.Nome).HasMaxLength(TamanhoNome).IsRequired();
        builder.Property(i => i.PrincipioAtivo).HasMaxLength(TamanhoPrincipioAtivo);
        builder.Property(i => i.Concentracao).HasMaxLength(TamanhoConcentracao);
        builder.Property(i => i.Unidade).HasMaxLength(TamanhoUnidade).IsRequired();
        builder.Property(i => i.EstoqueMinimo).HasPrecision(12, 2);
        builder.Property(i => i.Observacoes).HasMaxLength(TamanhoObservacoes);

        // Mesmo nome e concentração = mesmo item (no SQL Server, dois NULL contam como iguais no índice único).
        builder.HasIndex(i => new { i.Nome, i.Concentracao }).IsUnique();

        builder.HasMany(i => i.Lotes).WithOne(l => l.Item)
            .HasForeignKey(l => l.ItemId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class LoteEstoqueConfiguration : IEntityTypeConfiguration<LoteEstoque>
{
    public const int TamanhoNumero = 50;

    public void Configure(EntityTypeBuilder<LoteEstoque> builder)
    {
        builder.ToTable("LotesEstoque");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Numero).HasMaxLength(TamanhoNumero).IsRequired();
        builder.Property(l => l.Quantidade).HasPrecision(12, 2);
        builder.HasIndex(l => new { l.ItemId, l.Numero }).IsUnique();
        // Alertas de validade e escolha do lote que vence primeiro.
        builder.HasIndex(l => l.Validade);
    }
}

public class MovimentacaoEstoqueConfiguration : IEntityTypeConfiguration<MovimentacaoEstoque>
{
    public const int TamanhoObservacao = 500;

    public void Configure(EntityTypeBuilder<MovimentacaoEstoque> builder)
    {
        builder.ToTable("MovimentacoesEstoque");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Quantidade).HasPrecision(12, 2);
        builder.Property(m => m.Observacao).HasMaxLength(TamanhoObservacao);
        builder.HasIndex(m => new { m.ItemId, m.Data });

        // Restrict: o histórico de movimentações não é apagado (rastreabilidade do estoque).
        builder.HasOne(m => m.Item).WithMany().HasForeignKey(m => m.ItemId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(m => m.Lote).WithMany().HasForeignKey(m => m.LoteId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(m => m.Usuario).WithMany().HasForeignKey(m => m.UsuarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(m => m.Receituario).WithMany()
            .HasForeignKey(m => m.ReceituarioId).OnDelete(DeleteBehavior.Restrict);
    }
}
