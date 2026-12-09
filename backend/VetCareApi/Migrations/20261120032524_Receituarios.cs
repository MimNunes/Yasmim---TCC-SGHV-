using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VetCareApi.Migrations
{
    /// <inheritdoc />
    public partial class Receituarios : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ReceituarioId",
                table: "MovimentacoesEstoque",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Receituarios",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProntuarioId = table.Column<int>(type: "int", nullable: false),
                    VeterinarioId = table.Column<int>(type: "int", nullable: false),
                    DataEmissao = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Orientacoes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Receituarios", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Receituarios_Funcionarios_VeterinarioId",
                        column: x => x.VeterinarioId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Receituarios_Prontuarios_ProntuarioId",
                        column: x => x.ProntuarioId,
                        principalTable: "Prontuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ItensReceituario",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ReceituarioId = table.Column<int>(type: "int", nullable: false),
                    Ordem = table.Column<int>(type: "int", nullable: false),
                    ItemEstoqueId = table.Column<int>(type: "int", nullable: true),
                    Medicamento = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Posologia = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    QuantidadeDispensada = table.Column<decimal>(type: "decimal(12,2)", precision: 12, scale: 2, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ItensReceituario", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ItensReceituario_ItensEstoque_ItemEstoqueId",
                        column: x => x.ItemEstoqueId,
                        principalTable: "ItensEstoque",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ItensReceituario_Receituarios_ReceituarioId",
                        column: x => x.ReceituarioId,
                        principalTable: "Receituarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MovimentacoesEstoque_ReceituarioId",
                table: "MovimentacoesEstoque",
                column: "ReceituarioId");

            migrationBuilder.CreateIndex(
                name: "IX_ItensReceituario_ItemEstoqueId",
                table: "ItensReceituario",
                column: "ItemEstoqueId");

            migrationBuilder.CreateIndex(
                name: "IX_ItensReceituario_ReceituarioId",
                table: "ItensReceituario",
                column: "ReceituarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Receituarios_ProntuarioId",
                table: "Receituarios",
                column: "ProntuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Receituarios_VeterinarioId",
                table: "Receituarios",
                column: "VeterinarioId");

            migrationBuilder.AddForeignKey(
                name: "FK_MovimentacoesEstoque_Receituarios_ReceituarioId",
                table: "MovimentacoesEstoque",
                column: "ReceituarioId",
                principalTable: "Receituarios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_MovimentacoesEstoque_Receituarios_ReceituarioId",
                table: "MovimentacoesEstoque");

            migrationBuilder.DropTable(
                name: "ItensReceituario");

            migrationBuilder.DropTable(
                name: "Receituarios");

            migrationBuilder.DropIndex(
                name: "IX_MovimentacoesEstoque_ReceituarioId",
                table: "MovimentacoesEstoque");

            migrationBuilder.DropColumn(
                name: "ReceituarioId",
                table: "MovimentacoesEstoque");
        }
    }
}
