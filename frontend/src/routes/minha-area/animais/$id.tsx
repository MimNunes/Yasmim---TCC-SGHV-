import { createFileRoute } from '@tanstack/react-router';
import { AnimalTutor } from '../../../pages/areaTutor/AnimalTutor';

export const Route = createFileRoute('/minha-area/animais/$id')({
  component: function RotaAnimalTutor() {
    const { id } = Route.useParams();
    return <AnimalTutor key={id} id={Number(id)} />;
  },
});
