import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';
import { PERFIS_FUNCIONARIOS } from '../../models/auth';

// Agenda: restrita a funcionários, como o ConsultasController.
export const Route = createFileRoute('/agenda')({
  component: () => (
    <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ProtectedRoute>
  ),
});
