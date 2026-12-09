import { createFileRoute } from '@tanstack/react-router';
import { Prontuario } from '../../pages/prontuarios/Prontuario';

export const Route = createFileRoute('/prontuarios/$id')({
  component: function RotaProntuario() {
    const { id } = Route.useParams();
    return <Prontuario key={id} id={Number(id)} />;
  },
});
