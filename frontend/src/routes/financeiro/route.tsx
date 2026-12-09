import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';

// Financeiro (RF08): administrador e atendente, como o FinanceiroController.
export const Route = createFileRoute('/financeiro')({
  component: () => (
    <ProtectedRoute perfis={['Administrador', 'Atendente']}>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ProtectedRoute>
  ),
});
