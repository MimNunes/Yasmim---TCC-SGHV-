using Microsoft.Extensions.Options;
using VetCareApi.Settings;

namespace VetCareApi.Services;

// Guarda e lê arquivos de resultado de exame no disco do servidor.
// Isolado numa interface para que um armazenamento em nuvem possa substituí-lo na hospedagem.
public interface IArmazenamentoArquivos
{
    Task<string> SalvarAsync(Stream conteudo, string extensao, CancellationToken ct = default);
    Stream Abrir(string nomeArmazenado);
    void Excluir(string nomeArmazenado);
}

public class ArmazenamentoLocal : IArmazenamentoArquivos
{
    private readonly string _pasta;

    public ArmazenamentoLocal(IOptions<ArmazenamentoSettings> opcoes, IWebHostEnvironment ambiente)
    {
        _pasta = Path.GetFullPath(Path.Combine(ambiente.ContentRootPath, opcoes.Value.PastaExames));
        Directory.CreateDirectory(_pasta);
    }

    public async Task<string> SalvarAsync(Stream conteudo, string extensao, CancellationToken ct = default)
    {
        var nome = $"{Guid.NewGuid():N}{extensao}";
        await using var destino = new FileStream(Caminho(nome), FileMode.CreateNew, FileAccess.Write);
        await conteudo.CopyToAsync(destino, ct);
        return nome;
    }

    public Stream Abrir(string nomeArmazenado) =>
        new FileStream(Caminho(nomeArmazenado), FileMode.Open, FileAccess.Read, FileShare.Read);

    public void Excluir(string nomeArmazenado)
    {
        var caminho = Caminho(nomeArmazenado);
        if (File.Exists(caminho)) File.Delete(caminho);
    }

    // Só aceita o nome gerado (sem pastas): impede que um nome manipulado aponte para fora da pasta.
    private string Caminho(string nome)
    {
        if (nome != Path.GetFileName(nome)) throw new ArgumentException("Nome de arquivo inválido.", nameof(nome));
        return Path.Combine(_pasta, nome);
    }
}
