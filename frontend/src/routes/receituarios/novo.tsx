import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { ErroCarregamento } from '../../components/ui';
import { EmitirReceituario } from '../../pages/receituarios/EmitirReceituario';

// Emitido a partir do prontuário em atendimento; só o veterinário emite (RN07).
const buscaSchema = z.object({
  prontuarioId: z.number().int().positive().optional().catch(undefined),
});

export const Route = createFileRoute('/receituarios/novo')({
  validateSearch: buscaSchema,
  component: function RotaEmitirReceituario() {
    const { prontuarioId } = Route.useSearch();
    return (
      <ProtectedRoute perfis={['Veterinario']}>
        {prontuarioId ? (
          <EmitirReceituario key={prontuarioId} prontuarioId={prontuarioId} />
        ) : (
          <ErroCarregamento mensagem="Abra o receituário a partir do prontuário do atendimento." />
        )}
      </ProtectedRoute>
    );
  },
});
