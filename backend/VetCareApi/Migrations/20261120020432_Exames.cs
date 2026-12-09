using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VetCareApi.Migrations
{
    /// <inheritdoc />
    public partial class Exames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Exames",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AnimalId = table.Column<int>(type: "int", nullable: false),
                    ProntuarioId = table.Column<int>(type: "int", nullable: true),
                    VeterinarioSolicitanteId = table.Column<int>(type: "int", nullable: false),
                    Tipo = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Categoria = table.Column<int>(type: "int", nullable: false),
                    Prioridade = table.Column<int>(type: "int", nullable: false),
                    HipoteseDiagnostica = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ObservacoesLaboratorio = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    DataSolicitacao = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PrevisaoResultado = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    DataResultado = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Laudo = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    ResultadoRegistradoPorId = table.Column<int>(type: "int", nullable: true),
                    Interpretacao = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    DataInterpretacao = table.Column<DateTime>(type: "datetime2", nullable: true),
                    InterpretadoPorId = table.Column<int>(type: "int", nullable: true),
                    DataCancelamento = table.Column<DateTime>(type: "datetime2", nullable: true),
                    MotivoCancelamento = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CanceladoPorId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Exames", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Exames_Animais_AnimalId",
                        column: x => x.AnimalId,
                        principalTable: "Animais",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exames_AspNetUsers_CanceladoPorId",
                        column: x => x.CanceladoPorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exames_AspNetUsers_ResultadoRegistradoPorId",
                        column: x => x.ResultadoRegistradoPorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exames_Funcionarios_InterpretadoPorId",
                        column: x => x.InterpretadoPorId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exames_Funcionarios_VeterinarioSolicitanteId",
                        column: x => x.VeterinarioSolicitanteId,
                        principalTable: "Funcionarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exames_Prontuarios_ProntuarioId",
                        column: x => x.ProntuarioId,
                        principalTable: "Prontuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ArquivosExame",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ExameId = table.Column<int>(type: "int", nullable: false),
                    NomeOriginal = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    NomeArmazenado = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TipoConteudo = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TamanhoBytes = table.Column<long>(type: "bigint", nullable: false),
                    DataEnvio = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EnviadoPorId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArquivosExame", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ArquivosExame_AspNetUsers_EnviadoPorId",
                        column: x => x.EnviadoPorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ArquivosExame_Exames_ExameId",
                        column: x => x.ExameId,
                        principalTable: "Exames",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ParametrosExame",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ExameId = table.Column<int>(type: "int", nullable: false),
                    Ordem = table.Column<int>(type: "int", nullable: false),
                    Nome = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Resultado = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Referencia = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Situacao = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ParametrosExame", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ParametrosExame_Exames_ExameId",
                        column: x => x.ExameId,
                        principalTable: "Exames",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ArquivosExame_EnviadoPorId",
                table: "ArquivosExame",
                column: "EnviadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_ArquivosExame_ExameId",
                table: "ArquivosExame",
                column: "ExameId");

            migrationBuilder.CreateIndex(
                name: "IX_ArquivosExame_NomeArmazenado",
                table: "ArquivosExame",
                column: "NomeArmazenado",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Exames_AnimalId_DataSolicitacao",
                table: "Exames",
                columns: new[] { "AnimalId", "DataSolicitacao" });

            migrationBuilder.CreateIndex(
                name: "IX_Exames_CanceladoPorId",
                table: "Exames",
                column: "CanceladoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Exames_InterpretadoPorId",
                table: "Exames",
                column: "InterpretadoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Exames_ProntuarioId",
                table: "Exames",
                column: "ProntuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_Exames_ResultadoRegistradoPorId",
                table: "Exames",
                column: "ResultadoRegistradoPorId");

            migrationBuilder.CreateIndex(
                name: "IX_Exames_Status_DataSolicitacao",
                table: "Exames",
                columns: new[] { "Status", "DataSolicitacao" });

            migrationBuilder.CreateIndex(
                name: "IX_Exames_VeterinarioSolicitanteId",
                table: "Exames",
                column: "VeterinarioSolicitanteId");

            migrationBuilder.CreateIndex(
                name: "IX_ParametrosExame_ExameId",
                table: "ParametrosExame",
                column: "ExameId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ArquivosExame");

            migrationBuilder.DropTable(
                name: "ParametrosExame");

            migrationBuilder.DropTable(
                name: "Exames");
        }
    }
}
