import { createFileRoute } from '@tanstack/react-router';
import { FuncionarioForm } from '../../../../pages/funcionarios/FuncionarioForm';

export const Route = createFileRoute('/cadastros/funcionarios/$id/editar')({
  component: function RotaEditarFuncionario() {
    const { id } = Route.useParams();
    return <FuncionarioForm key={id} id={Number(id)} />;
  },
});
