using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VetCareApi.Migrations
{
    /// <inheritdoc />
    public partial class Internacoes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Leitos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Identificacao = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Ativo = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Leitos", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Internacoes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AnimalId = table.Column<int>(type: "int", nullable: false),
                    LeitoId = table.Column<int>(type: "int", nullable: false),
                    VeterinarioId = table.Column<int>(type: "int", nullable: false),
                    DataEntrada = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Motivo = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    DataSaida = table.Column<DateTime>(type: "datetime2", nullable: true),
                    VeterinarioAltaId = table.Column<int>(type: "int", nullable: true),
                    ResumoAlta = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Internacoes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Internacoes_Animais_AnimalId",
                        column: x => x.AnimalId,
                        principalTable: "Animais",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Internacoes_Funcionarios_VeterinarioAltaId",
                        column: x => x.VeterinarioAltaId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Internacoes_Funcionarios_VeterinarioId",
                        column: x => x.VeterinarioId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Internacoes_Leitos_LeitoId",
                        column: x => x.LeitoId,
                        principalTable: "Leitos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Internacoes_AnimalAtivo",
                table: "Internacoes",
                column: "AnimalId",
                unique: true,
                filter: "[DataSaida] IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Internacoes_LeitoAtivo",
                table: "Internacoes",
                column: "LeitoId",
                unique: true,
                filter: "[DataSaida] IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Internacoes_VeterinarioAltaId",
                table: "Internacoes",
                column: "VeterinarioAltaId");

            migrationBuilder.CreateIndex(
                name: "IX_Internacoes_VeterinarioId",
                table: "Internacoes",
                column: "VeterinarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Leitos_Identificacao",
                table: "Leitos",
                column: "Identificacao",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Internacoes");

            migrationBuilder.DropTable(
                name: "Leitos");
        }
    }
}
