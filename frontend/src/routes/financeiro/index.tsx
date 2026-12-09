import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { Financeiro } from '../../pages/financeiro/Financeiro';

// "Em aberto" é o padrão (omitido da URL); "todas" vai explícito.
const buscaSchema = z.object({
  busca: z.string().optional().catch(undefined),
  pagina: z.number().int().min(1).optional().catch(undefined),
  situacao: z.enum(['EmAberto', 'Quitadas', 'Todas']).optional().catch(undefined),
});

export const Route = createFileRoute('/financeiro/')({
  validateSearch: buscaSchema,
  component: function RotaFinanceiro() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    const situacao = search.situacao === 'Todas' ? undefined : (search.situacao ?? 'EmAberto');
    return (
      <Financeiro
        busca={search.busca ?? ''}
        pagina={search.pagina ?? 1}
        situacao={situacao}
        onMudarFiltro={(mudanca) =>
          navigate({
            search: (atual) => {
              const busca = 'busca' in mudanca ? mudanca.busca : atual.busca;
              const pagina = 'pagina' in mudanca ? mudanca.pagina : atual.pagina;
              const s = 'situacao' in mudanca ? (mudanca.situacao ?? 'Todas') : atual.situacao;
              return {
                busca: busca || undefined,
                pagina: pagina && pagina > 1 ? pagina : undefined,
                situacao: s === 'EmAberto' ? undefined : s,
              };
            },
            replace: true,
          })
        }
      />
    );
  },
});
