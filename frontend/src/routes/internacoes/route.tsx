import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';
import { PERFIS_FUNCIONARIOS } from '../../models/auth';

// Internação (RF05): consulta por funcionários, como o InternacoesController.
export const Route = createFileRoute('/internacoes')({
  component: () => (
    <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ProtectedRoute>
  ),
});
