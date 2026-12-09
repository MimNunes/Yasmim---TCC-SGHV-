import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../../components/ProtectedRoute';

// Gestão da equipe é exclusiva do administrador, como o FuncionariosController.
export const Route = createFileRoute('/cadastros/funcionarios')({
  component: () => (
    <ProtectedRoute perfis={['Administrador']}>
      <Outlet />
    </ProtectedRoute>
  ),
});
