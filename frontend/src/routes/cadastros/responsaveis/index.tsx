import { createFileRoute } from '@tanstack/react-router';
import { ResponsaveisLista } from '../../../pages/responsaveis/ResponsaveisLista';
import { filtroDaUrl, filtroListaSchema, filtroParaUrl } from '../../../schemas/filtroLista';

export const Route = createFileRoute('/cadastros/responsaveis/')({
  validateSearch: filtroListaSchema,
  component: function RotaResponsaveis() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <ResponsaveisLista
        {...filtroDaUrl(search)}
        onMudarFiltro={(mudanca) =>
          navigate({ search: (atual) => filtroParaUrl(atual, mudanca), replace: true })
        }
      />
    );
  },
});
