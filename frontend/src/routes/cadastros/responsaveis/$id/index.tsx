import { createFileRoute } from '@tanstack/react-router';
import { ResponsavelDetalhe } from '../../../../pages/responsaveis/ResponsavelDetalhe';

export const Route = createFileRoute('/cadastros/responsaveis/$id/')({
  component: function RotaResponsavel() {
    const { id } = Route.useParams();
    return <ResponsavelDetalhe key={id} id={Number(id)} />;
  },
});
