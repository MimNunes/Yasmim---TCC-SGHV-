using Microsoft.EntityFrameworkCore;
using VetCareApi.Context;
using VetCareApi.Models;

namespace VetCareApi.Repositories;

public interface IRefreshTokenRepository
{
    Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken ct = default);
    Task AddAsync(RefreshToken token, CancellationToken ct = default);
    Task RevogarTodosDoUsuarioAsync(int usuarioId, DateTime dataRevogacao, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public class RefreshTokenRepository(VetCareContext context) : IRefreshTokenRepository
{
    // Com tracking: o token encontrado é revogado em seguida.
    public Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken ct = default) =>
        context.RefreshTokens
            .Include(t => t.Usuario)
            .FirstOrDefaultAsync(t => t.TokenHash == tokenHash, ct);

    public async Task AddAsync(RefreshToken token, CancellationToken ct = default) =>
        await context.RefreshTokens.AddAsync(token, ct);

    public Task RevogarTodosDoUsuarioAsync(int usuarioId, DateTime dataRevogacao, CancellationToken ct = default) =>
        context.RefreshTokens
            .Where(t => t.UsuarioId == usuarioId && t.DataRevogacao == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.DataRevogacao, dataRevogacao), ct);

    public Task SaveChangesAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
}
