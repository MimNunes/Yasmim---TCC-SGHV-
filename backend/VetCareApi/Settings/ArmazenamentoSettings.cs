namespace VetCareApi.Settings;

// Onde ficam os arquivos de resultado de exame (RF15). Caminho relativo à raiz do projeto,
// fora do wwwroot: o conteúdo só sai pelo endpoint autenticado de exames.
public class ArmazenamentoSettings
{
    public const string Secao = "Armazenamento";

    public string PastaExames { get; set; } = "App_Data/exames";
    public long TamanhoMaximoBytes { get; set; } = 10 * 1024 * 1024;
}
