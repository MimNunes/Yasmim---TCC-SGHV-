import { PERFIS, type Perfil, type Usuario } from '../models/auth';

// Claims emitidas por backend/VetCareApi/Services/JwtTokenService.cs (nomes curtos).
type JwtPayload = {
  sub: string;
  email: string;
  name: string;
  // String quando o usuário tem um perfil; array quando tem vários.
  role?: string | string[];
  exp: number;
};

// Decodifica sem verificar a assinatura — isso é papel do servidor. Serve só para exibir dados do usuário.
export function decodificarJwt(token: string): JwtPayload | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;

  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const binario = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    // TextDecoder preserva acentos do nome (UTF-8), que o atob sozinho corromperia.
    const json = new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

function normalizarPerfis(role: JwtPayload['role']): Perfil[] {
  const lista = Array.isArray(role) ? role : role ? [role] : [];
  return lista.filter((p): p is Perfil => (PERFIS as readonly string[]).includes(p));
}

export function usuarioDoToken(token: string): Usuario | null {
  const payload = decodificarJwt(token);
  if (!payload) return null;

  return {
    id: Number(payload.sub),
    nome: payload.name,
    email: payload.email,
    perfis: normalizarPerfis(payload.role),
  };
}
