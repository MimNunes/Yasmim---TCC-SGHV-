import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { EstoqueLista } from '../../pages/estoque/EstoqueLista';

// Busca, página, inativos e alerta na URL (padrão das listas de cadastro).
const buscaSchema = z.object({
  busca: z.string().optional().catch(undefined),
  pagina: z.number().int().min(1).optional().catch(undefined),
  inativos: z.boolean().optional().catch(undefined),
  alerta: z.enum(['AbaixoDoMinimo', 'Vencendo', 'Vencidos']).optional().catch(undefined),
});

export const Route = createFileRoute('/estoque/')({
  validateSearch: buscaSchema,
  component: function RotaEstoque() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <EstoqueLista
        busca={search.busca ?? ''}
        pagina={search.pagina ?? 1}
        inativos={search.inativos ?? false}
        alerta={search.alerta}
        onMudarFiltro={(mudanca) =>
          navigate({
            search: (atual) => {
              const f = { ...atual, ...mudanca };
              return {
                busca: f.busca || undefined,
                pagina: f.pagina && f.pagina > 1 ? f.pagina : undefined,
                inativos: f.inativos || undefined,
                alerta: f.alerta,
              };
            },
            replace: true,
          })
        }
      />
    );
  },
});
