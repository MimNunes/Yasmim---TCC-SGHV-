import { createFileRoute, Navigate } from '@tanstack/react-router';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { useAuth } from '../hooks/useAuth';
import { PERFIS_FUNCIONARIOS } from '../models/auth';
import { Inicio } from '../pages/Inicio';

export const Route = createFileRoute('/')({
  component: () => (
    <ProtectedRoute>
      <InicioPorPerfil />
    </ProtectedRoute>
  ),
});

// O tutor não usa a tela inicial da equipe: entra direto na área do tutor.
function InicioPorPerfil() {
  const { temPerfil } = useAuth();
  if (!temPerfil(...PERFIS_FUNCIONARIOS) && temPerfil('Tutor'))
    return <Navigate to="/minha-area" replace />;
  return <Inicio />;
}
