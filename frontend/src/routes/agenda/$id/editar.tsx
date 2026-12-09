import { createFileRoute } from '@tanstack/react-router';
import { ConsultaForm } from '../../../pages/agenda/ConsultaForm';

export const Route = createFileRoute('/agenda/$id/editar')({
  component: function RotaReagendar() {
    const { id } = Route.useParams();
    return <ConsultaForm key={id} id={Number(id)} />;
  },
});
