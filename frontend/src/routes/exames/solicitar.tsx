import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { SolicitarExame } from '../../pages/exames/SolicitarExame';

// animalId fixa o paciente; prontuarioId liga o exame ao atendimento em andamento (RF04).
const buscaSchema = z.object({
  animalId: z.number().int().positive().optional().catch(undefined),
  prontuarioId: z.number().int().positive().optional().catch(undefined),
});

// Solicitar é ato do veterinário (ExamesController).
export const Route = createFileRoute('/exames/solicitar')({
  validateSearch: buscaSchema,
  component: function RotaSolicitarExame() {
    const { animalId, prontuarioId } = Route.useSearch();
    return (
      <ProtectedRoute perfis={['Veterinario']}>
        <SolicitarExame key={animalId ?? 'livre'} animalId={animalId} prontuarioId={prontuarioId} />
      </ProtectedRoute>
    );
  },
});
