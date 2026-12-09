import { createFileRoute } from '@tanstack/react-router';
import { ItemEstoqueDetalhe } from '../../../pages/estoque/ItemEstoqueDetalhe';

export const Route = createFileRoute('/estoque/$id/')({
  component: function RotaItemEstoque() {
    const { id } = Route.useParams();
    return <ItemEstoqueDetalhe key={id} id={Number(id)} />;
  },
});
