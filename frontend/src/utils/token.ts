import type { AuthResponse } from '../models/auth';

const CHAVE = 'vetcare_auth_token';

export type TokensArmazenados = {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiraEm: string;
};

export function lerTokens(): TokensArmazenados | null {
  const bruto = localStorage.getItem(CHAVE);
  if (!bruto) return null;

  try {
    const tokens = JSON.parse(bruto) as TokensArmazenados;
    // Sessão vencida: o refresh também expirou, não há como renová-la.
    if (new Date(tokens.refreshTokenExpiraEm) <= new Date()) {
      limparTokens();
      return null;
    }
    return tokens;
  } catch {
    // Conteúdo corrompido ou de versão antiga: descarta e força novo login.
    limparTokens();
    return null;
  }
}

export function salvarTokens(resposta: AuthResponse): void {
  const tokens: TokensArmazenados = {
    accessToken: resposta.accessToken,
    refreshToken: resposta.refreshToken,
    refreshTokenExpiraEm: resposta.refreshTokenExpiraEm,
  };
  localStorage.setItem(CHAVE, JSON.stringify(tokens));
}

export function limparTokens(): void {
  localStorage.removeItem(CHAVE);
}
