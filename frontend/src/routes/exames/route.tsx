import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';
import { PERFIS_FUNCIONARIOS } from '../../models/auth';

// Exames: consulta e registro de resultado por funcionários, como o ExamesController.
export const Route = createFileRoute('/exames')({
  component: () => (
    <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ProtectedRoute>
  ),
});
