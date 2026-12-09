import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AppLayout } from '../layouts/AppLayout';
import { PERFIS_FUNCIONARIOS } from '../models/auth';
import { Pesquisa } from '../pages/Pesquisa';

// Termo e categoria na URL: a busca sobrevive a voltar/recarregar e pode ser aberta por links
// (cabeçalho e buscas rápidas da tela inicial).
const buscaSchema = z.object({
  q: z.string().optional().catch(undefined),
  categoria: z
    .enum(['pacientes', 'responsaveis', 'veterinarios', 'exames'])
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute('/pesquisa')({
  validateSearch: buscaSchema,
  component: function RotaPesquisa() {
    const { q = '', categoria = 'pacientes' } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <ProtectedRoute perfis={PERFIS_FUNCIONARIOS}>
        <AppLayout>
          {/* key: o campo de busca reinicia com o termo da URL quando ele muda (ex.: busca do cabeçalho). */}
          <Pesquisa
            key={q}
            q={q}
            categoria={categoria}
            onBuscar={(f) =>
              navigate({
                search: {
                  q: f.q || undefined,
                  categoria: f.categoria === 'pacientes' ? undefined : f.categoria,
                },
              })
            }
          />
        </AppLayout>
      </ProtectedRoute>
    );
  },
});
