import { createFileRoute } from '@tanstack/react-router';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { ItemEstoqueForm } from '../../pages/estoque/ItemEstoqueForm';

// Cadastro de itens: administrador e atendente (EstoqueController).
export const Route = createFileRoute('/estoque/novo')({
  component: () => (
    <ProtectedRoute perfis={['Administrador', 'Atendente']}>
      <ItemEstoqueForm />
    </ProtectedRoute>
  ),
});
