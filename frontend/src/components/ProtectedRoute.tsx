import { Link, Navigate, useLocation } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { Perfil } from '../models/auth';

type ProtectedRouteProps = {
  children: ReactNode;
  // Sem perfis: basta estar autenticado. Com perfis: exige pelo menos um deles (RN18).
  perfis?: Perfil[];
};

// Melhora a experiência escondendo telas sem permissão. A proteção real é o [Authorize] do back-end.
export function ProtectedRoute({ children, perfis }: ProtectedRouteProps) {
  const { autenticado, temPerfil } = useAuth();
  const location = useLocation();
  // Captura o destino na montagem. Com location.href direto, o componente re-renderiza durante a
  // própria navegação já vendo "/login?redirect=…" e aninha o parâmetro infinitamente.
  const [destino] = useState(location.href);

  if (!autenticado) {
    return <Navigate to="/login" search={{ redirect: destino }} replace />;
  }

  if (perfis && !temPerfil(...perfis)) {
    return (
      <main className="grid min-h-full flex-1 place-items-center p-6">
        <div className="max-w-sm rounded-2xl bg-surface p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold">Acesso não permitido</h1>
          <p className="mt-2 text-sm text-muted">
            Seu perfil não tem permissão para acessar esta página.
          </p>
          <Link to="/" className="mt-4 inline-block text-sm font-semibold text-primary-dark">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return children;
}
