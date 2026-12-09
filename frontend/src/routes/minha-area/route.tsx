import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';

// Área do tutor: só o perfil Tutor, como o MinhaAreaController.
export const Route = createFileRoute('/minha-area')({
  component: () => (
    <ProtectedRoute perfis={['Tutor']}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ProtectedRoute>
  ),
});
