using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.DTOs.Comum;
using VetCareApi.DTOs.Exames;
using VetCareApi.DTOs.Mappings;
using VetCareApi.Models;
using VetCareApi.Models.Enums;
using VetCareApi.Utils;

namespace VetCareApi.Repositories;

public interface IExameRepository
{
    Task<PaginaResponse<ExameResumoResponse>> ListarAsync(ListarExamesQuery filtro, CancellationToken ct = default);
    Task<ExameResponse?> GetResponseAsync(int id, CancellationToken ct = default);
    Task<Exame?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<ArquivoExame?> GetArquivoAsync(int exameId, int arquivoId, CancellationToken ct = default);
    Task<IndicadoresExamesResponse> ContarIndicadoresAsync(DateTime inicioMesUtc, CancellationToken ct = default);
    Task AddAsync(Exame exame, CancellationToken ct = default);
    void RemoverParametros(IEnumerable<ParametroExame> parametros);
    void RemoverArquivo(ArquivoExame arquivo);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class ExameRepository(VetCareContext context) : IExameRepository
{
    public async Task<PaginaResponse<ExameResumoResponse>> ListarAsync(ListarExamesQuery filtro,
        CancellationToken ct = default)
    {
        var query = context.Exames.AsNoTracking();

        if (filtro.AnimalId is { } animalId) query = query.Where(e => e.AnimalId == animalId);
        if (filtro.ProntuarioId is { } prontuarioId) query = query.Where(e => e.ProntuarioId == prontuarioId);

        query = filtro.Situacao switch
        {
            FiltroSituacaoExame.Aguardando => query.Where(e => e.Status == StatusExame.Solicitado),
            FiltroSituacaoExame.Concluidos => query.Where(e => e.Status == StatusExame.Concluido),
            FiltroSituacaoExame.Alterados => query.Where(ExameMappings.EhAlterado),
            FiltroSituacaoExame.Cancelados => query.Where(e => e.Status == StatusExame.Cancelado),
            // "Todos" não mostra os cancelados, que só aparecem quando pedidos.
            _ => query.Where(e => e.Status != StatusExame.Cancelado)
        };

        if (!string.IsNullOrWhiteSpace(filtro.Busca))
        {
            var termo = filtro.Busca.Trim();
            var digitos = Documentos.SomenteDigitos(termo);
            query = query.Where(e => e.Tipo.Contains(termo)
                                     || e.Animal.Nome.Contains(termo)
                                     || e.Animal.Tutor.Nome.Contains(termo)
                                     || (digitos.Length >= 3 && e.Animal.Tutor.Cpf.Contains(digitos)));
        }

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderByDescending(e => e.DataSolicitacao)
            .Skip((filtro.Pagina - 1) * filtro.TamanhoPagina)
            .Take(filtro.TamanhoPagina)
            .Select(ExameMappings.ParaResumo)
            .ToListAsync(ct);

        return new PaginaResponse<ExameResumoResponse>(itens, total, filtro.Pagina, filtro.TamanhoPagina);
    }

    public Task<ExameResponse?> GetResponseAsync(int id, CancellationToken ct = default) =>
        context.Exames.AsNoTracking().Where(e => e.Id == id).Select(ExameMappings.ParaResponse)
            .FirstOrDefaultAsync(ct);

    // Com tracking e com os filhos: registrar o resultado substitui a tabela de parâmetros.
    public Task<Exame?> GetByIdAsync(int id, CancellationToken ct = default) =>
        context.Exames
            .Include(e => e.Parametros)
            .Include(e => e.Arquivos)
            .AsSplitQuery()
            .FirstOrDefaultAsync(e => e.Id == id, ct);

    public Task<ArquivoExame?> GetArquivoAsync(int exameId, int arquivoId, CancellationToken ct = default) =>
        context.ArquivosExame.AsNoTracking().FirstOrDefaultAsync(a => a.Id == arquivoId && a.ExameId == exameId, ct);

    // Sequencial: as contagens compartilham o mesmo DbContext, que não aceita uso concorrente.
    public async Task<IndicadoresExamesResponse> ContarIndicadoresAsync(DateTime inicioMesUtc,
        CancellationToken ct = default)
    {
        var doMes = context.Exames.Where(e => e.DataSolicitacao >= inicioMesUtc && e.Status != StatusExame.Cancelado);
        return new IndicadoresExamesResponse(
            await doMes.CountAsync(ct),
            // Pendentes de qualquer mês: continuam exigindo acompanhamento.
            await context.Exames.CountAsync(e => e.Status == StatusExame.Solicitado, ct),
            await doMes.CountAsync(e => e.Status == StatusExame.Concluido, ct),
            await doMes.Where(ExameMappings.EhAlterado).CountAsync(ct));
    }

    public async Task AddAsync(Exame exame, CancellationToken ct = default) =>
        await context.Exames.AddAsync(exame, ct);

    public void RemoverParametros(IEnumerable<ParametroExame> parametros) =>
        context.ParametrosExame.RemoveRange(parametros);

    public void RemoverArquivo(ArquivoExame arquivo) => context.ArquivosExame.Remove(arquivo);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
