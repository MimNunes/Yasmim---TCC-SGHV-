import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';
import { PERFIS_FUNCIONARIOS } from '../../models/auth';

// Estoque (RF07): consulta e saídas por funcionários, como o EstoqueController.
export const Route = createFileRoute('/estoque')({
  component: () => (
    <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ProtectedRoute>
  ),
});
