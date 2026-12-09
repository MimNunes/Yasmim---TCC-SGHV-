import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { Exames } from '../../pages/exames/Exames';

// Busca, filtro, página e exame selecionado na URL: voltar ou recarregar mantém a tela.
const buscaSchema = z.object({
  busca: z.string().optional().catch(undefined),
  situacao: z
    .enum(['Aguardando', 'Concluidos', 'Alterados', 'Cancelados'])
    .optional()
    .catch(undefined),
  pagina: z.number().int().min(1).optional().catch(undefined),
  id: z.number().int().positive().optional().catch(undefined),
});

export const Route = createFileRoute('/exames/')({
  validateSearch: buscaSchema,
  component: function RotaExames() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <Exames
        busca={search.busca ?? ''}
        situacao={search.situacao}
        pagina={search.pagina ?? 1}
        id={search.id}
        onMudar={(mudanca) =>
          navigate({
            search: (atual) => {
              const f = { ...atual, ...mudanca };
              return {
                busca: f.busca || undefined,
                situacao: f.situacao,
                pagina: f.pagina && f.pagina > 1 ? f.pagina : undefined,
                id: f.id,
              };
            },
            replace: true,
          })
        }
      />
    );
  },
});
