using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VetCareApi.Migrations
{
    /// <inheritdoc />
    public partial class Prontuarios : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Prontuarios",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ConsultaId = table.Column<int>(type: "int", nullable: false),
                    VeterinarioId = table.Column<int>(type: "int", nullable: false),
                    DataAbertura = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DataEncerramento = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Anamnese = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    Diagnostico = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    EvolucaoClinica = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    Tratamento = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    RetornoConsultaId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Prontuarios", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Prontuarios_Consultas_ConsultaId",
                        column: x => x.ConsultaId,
                        principalTable: "Consultas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Prontuarios_Consultas_RetornoConsultaId",
                        column: x => x.RetornoConsultaId,
                        principalTable: "Consultas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Prontuarios_Funcionarios_VeterinarioId",
                        column: x => x.VeterinarioId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "AditamentosProntuario",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProntuarioId = table.Column<int>(type: "int", nullable: false),
                    VeterinarioId = table.Column<int>(type: "int", nullable: false),
                    Texto = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    DataRegistro = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AditamentosProntuario", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AditamentosProntuario_Funcionarios_VeterinarioId",
                        column: x => x.VeterinarioId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AditamentosProntuario_Prontuarios_ProntuarioId",
                        column: x => x.ProntuarioId,
                        principalTable: "Prontuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AditamentosProntuario_ProntuarioId",
                table: "AditamentosProntuario",
                column: "ProntuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_AditamentosProntuario_VeterinarioId",
                table: "AditamentosProntuario",
                column: "VeterinarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Prontuarios_ConsultaId",
                table: "Prontuarios",
                column: "ConsultaId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Prontuarios_RetornoConsultaId",
                table: "Prontuarios",
                column: "RetornoConsultaId");

            migrationBuilder.CreateIndex(
                name: "IX_Prontuarios_VeterinarioId",
                table: "Prontuarios",
                column: "VeterinarioId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AditamentosProntuario");

            migrationBuilder.DropTable(
                name: "Prontuarios");
        }
    }
}
