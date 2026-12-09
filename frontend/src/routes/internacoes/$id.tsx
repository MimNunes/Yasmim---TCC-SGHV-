import { createFileRoute } from '@tanstack/react-router';
import { InternacaoDetalhe } from '../../pages/internacoes/InternacaoDetalhe';

export const Route = createFileRoute('/internacoes/$id')({
  component: function RotaInternacao() {
    const { id } = Route.useParams();
    return <InternacaoDetalhe key={id} id={Number(id)} />;
  },
});
