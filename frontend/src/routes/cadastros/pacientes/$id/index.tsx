import { createFileRoute } from '@tanstack/react-router';
import { PacienteDetalhe } from '../../../../pages/pacientes/PacienteDetalhe';

export const Route = createFileRoute('/cadastros/pacientes/$id/')({
  component: function RotaPaciente() {
    const { id } = Route.useParams();
    return <PacienteDetalhe key={id} id={Number(id)} />;
  },
});
