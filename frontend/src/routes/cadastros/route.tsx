import { createFileRoute, Outlet } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';
import { CadastrosLayout } from '../../layouts/CadastrosLayout';
import { PERFIS_FUNCIONARIOS } from '../../models/auth';

// Layout do módulo Cadastros: restrito a funcionários, como os endpoints /Tutores e /Animais.
export const Route = createFileRoute('/cadastros')({
  component: () => (
    <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
      <AppLayout>
        <CadastrosLayout>
          <Outlet />
        </CadastrosLayout>
      </AppLayout>
    </ProtectedRoute>
  ),
});
