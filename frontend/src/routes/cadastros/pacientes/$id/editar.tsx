import { createFileRoute } from '@tanstack/react-router';
import { PacienteForm } from '../../../../pages/pacientes/PacienteForm';

export const Route = createFileRoute('/cadastros/pacientes/$id/editar')({
  component: function RotaEditarPaciente() {
    const { id } = Route.useParams();
    return <PacienteForm key={id} id={Number(id)} />;
  },
});
