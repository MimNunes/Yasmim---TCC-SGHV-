import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { Agenda } from '../../pages/agenda/Agenda';
import { agoraBrasilia } from '../../utils/formatadores';

// Dia, veterinário e "mostrar canceladas" na URL: voltar ou recarregar mantém a visão da agenda.
const buscaSchema = z.object({
  data: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  veterinarioId: z.number().int().positive().optional().catch(undefined),
  canceladas: z.boolean().optional().catch(undefined),
});

export const Route = createFileRoute('/agenda/')({
  validateSearch: buscaSchema,
  component: function RotaAgenda() {
    const { data, veterinarioId, canceladas } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <Agenda
        data={data ?? agoraBrasilia().data}
        veterinarioId={veterinarioId}
        canceladas={canceladas ?? false}
        onMudarFiltro={(mudanca) =>
          navigate({
            search: (atual) => {
              const f = { ...atual, ...mudanca };
              return {
                data: f.data === agoraBrasilia().data ? undefined : f.data,
                veterinarioId: f.veterinarioId,
                canceladas: f.canceladas || undefined,
              };
            },
            replace: true,
          })
        }
      />
    );
  },
});
