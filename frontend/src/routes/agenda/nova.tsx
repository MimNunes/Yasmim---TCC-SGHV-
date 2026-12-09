import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ConsultaForm } from '../../pages/agenda/ConsultaForm';

// animalId: vem de "Agendar consulta" no paciente ou na pesquisa e fixa o paciente.
const buscaSchema = z.object({
  animalId: z.number().int().positive().optional().catch(undefined),
  veterinarioId: z.number().int().positive().optional().catch(undefined),
  data: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute('/agenda/nova')({
  validateSearch: buscaSchema,
  component: function RotaNovaConsulta() {
    const search = Route.useSearch();
    return <ConsultaForm key={search.animalId ?? 'livre'} {...search} />;
  },
});
