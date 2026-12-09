import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useEffect, useState } from 'react';
import type { AuthResponse, Perfil, Usuario } from '../models/auth';
import { authService } from '../services/auth';
import { usuarioDoToken } from '../utils/jwt';
import { lerTokens, limparTokens, salvarTokens } from '../utils/token';

export type AuthContextValue = {
  usuario: Usuario | null;
  autenticado: boolean;
  entrar: (resposta: AuthResponse) => void;
  sair: () => Promise<void>;
  temPerfil: (...perfis: Perfil[]) => boolean;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

// Leitura síncrona do storage: a sessão é restaurada sem requisição de rede na montagem.
function usuarioInicial(): Usuario | null {
  const tokens = lerTokens();
  return tokens ? usuarioDoToken(tokens.accessToken) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(usuarioInicial);
  const queryClient = useQueryClient();

  // LGPD: ao trocar de usuário, nada do cache do anterior (dados de pacientes, de outro tutor) é exibido.
  // api.ts dispara 'auth:unauthorized' quando o refresh falha (sessão expirada, usuário inativado — RN19).
  useEffect(() => {
    const encerrarSessao = () => {
      setUsuario(null);
      queryClient.clear();
    };
    window.addEventListener('auth:unauthorized', encerrarSessao);
    return () => window.removeEventListener('auth:unauthorized', encerrarSessao);
  }, [queryClient]);

  const entrar = (resposta: AuthResponse) => {
    queryClient.clear();
    salvarTokens(resposta);
    setUsuario(resposta.usuario);
  };

  const sair = async () => {
    const tokens = lerTokens();
    try {
      if (tokens) await authService.logout(tokens.refreshToken);
    } catch {
      // Falha no logout remoto não impede o local: sem o token no navegador a sessão acaba,
      // e o refresh token restante expira sozinho no servidor.
    } finally {
      limparTokens();
      setUsuario(null);
      queryClient.clear();
    }
  };

  const temPerfil = (...perfis: Perfil[]) =>
    !!usuario && perfis.some((perfil) => usuario.perfis.includes(perfil));

  return (
    <AuthContext.Provider value={{ usuario, autenticado: !!usuario, entrar, sair, temPerfil }}>
      {children}
    </AuthContext.Provider>
  );
}
