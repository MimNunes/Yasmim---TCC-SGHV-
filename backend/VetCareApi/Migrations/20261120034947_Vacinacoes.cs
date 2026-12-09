using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VetCareApi.Migrations
{
    /// <inheritdoc />
    public partial class Vacinacoes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Vacinacoes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AnimalId = table.Column<int>(type: "int", nullable: false),
                    Imunobiologico = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    DataAplicacao = table.Column<DateOnly>(type: "date", nullable: false),
                    Lote = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    DataReforco = table.Column<DateOnly>(type: "date", nullable: false),
                    Observacoes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    VeterinarioId = table.Column<int>(type: "int", nullable: false),
                    DataRegistro = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Vacinacoes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Vacinacoes_Animais_AnimalId",
                        column: x => x.AnimalId,
                        principalTable: "Animais",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Vacinacoes_Funcionarios_VeterinarioId",
                        column: x => x.VeterinarioId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Vacinacoes_AnimalId_Imunobiologico_DataAplicacao",
                table: "Vacinacoes",
                columns: new[] { "AnimalId", "Imunobiologico", "DataAplicacao" });

            migrationBuilder.CreateIndex(
                name: "IX_Vacinacoes_DataReforco",
                table: "Vacinacoes",
                column: "DataReforco");

            migrationBuilder.CreateIndex(
                name: "IX_Vacinacoes_VeterinarioId",
                table: "Vacinacoes",
                column: "VeterinarioId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Vacinacoes");
        }
    }
}
