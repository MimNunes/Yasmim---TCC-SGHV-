import { createFileRoute } from '@tanstack/react-router';
import { FuncionarioDetalhe } from '../../../../pages/funcionarios/FuncionarioDetalhe';

export const Route = createFileRoute('/cadastros/funcionarios/$id/')({
  component: function RotaFuncionario() {
    const { id } = Route.useParams();
    return <FuncionarioDetalhe key={id} id={Number(id)} />;
  },
});
