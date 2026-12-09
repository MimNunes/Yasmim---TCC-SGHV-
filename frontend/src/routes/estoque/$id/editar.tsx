import { createFileRoute } from '@tanstack/react-router';
import { ProtectedRoute } from '../../../components/ProtectedRoute';
import { ItemEstoqueForm } from '../../../pages/estoque/ItemEstoqueForm';

export const Route = createFileRoute('/estoque/$id/editar')({
  component: function RotaEditarItemEstoque() {
    const { id } = Route.useParams();
    return (
      <ProtectedRoute perfis={['Administrador', 'Atendente']}>
        <ItemEstoqueForm key={id} id={Number(id)} />
      </ProtectedRoute>
    );
  },
});
