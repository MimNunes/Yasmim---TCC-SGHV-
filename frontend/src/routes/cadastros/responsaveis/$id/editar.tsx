import { createFileRoute } from '@tanstack/react-router';
import { ResponsavelForm } from '../../../../pages/responsaveis/ResponsavelForm';

export const Route = createFileRoute('/cadastros/responsaveis/$id/editar')({
  component: function RotaEditarResponsavel() {
    const { id } = Route.useParams();
    return <ResponsavelForm key={id} id={Number(id)} />;
  },
});
