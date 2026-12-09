import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { AppLayout } from '../../layouts/AppLayout';
import { PERFIS_FUNCIONARIOS } from '../../models/auth';
import { DIAS_ALERTA_REFORCO } from '../../models/vacina';
import { Reforcos } from '../../pages/vacinas/Reforcos';

const buscaSchema = z.object({
  dias: z.number().int().min(0).max(365).optional().catch(undefined),
});

// RN21: lista de reforços para a equipe (funcionários), como o VacinacoesController.
export const Route = createFileRoute('/vacinas/')({
  validateSearch: buscaSchema,
  component: function RotaVacinas() {
    const { dias } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
        <AppLayout>
          <Reforcos
            dias={dias ?? DIAS_ALERTA_REFORCO}
            onMudarDias={(d) =>
              navigate({
                search: { dias: d === DIAS_ALERTA_REFORCO ? undefined : d },
                replace: true,
              })
            }
          />
        </AppLayout>
      </ProtectedRoute>
    );
  },
});
