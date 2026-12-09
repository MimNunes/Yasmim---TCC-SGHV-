import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { AgendarTutor } from '../../pages/areaTutor/AgendarTutor';

const buscaSchema = z.object({
  animalId: z.number().int().positive().optional().catch(undefined),
});

export const Route = createFileRoute('/minha-area/agendar')({
  validateSearch: buscaSchema,
  component: function RotaAgendarTutor() {
    const { animalId } = Route.useSearch();
    return <AgendarTutor animalId={animalId} />;
  },
});
