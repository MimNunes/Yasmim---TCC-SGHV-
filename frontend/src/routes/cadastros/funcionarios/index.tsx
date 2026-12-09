import { createFileRoute } from '@tanstack/react-router';
import { FuncionariosLista } from '../../../pages/funcionarios/FuncionariosLista';
import { filtroDaUrl, filtroListaSchema, filtroParaUrl } from '../../../schemas/filtroLista';

export const Route = createFileRoute('/cadastros/funcionarios/')({
  validateSearch: filtroListaSchema,
  component: function RotaFuncionarios() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <FuncionariosLista
        {...filtroDaUrl(search)}
        onMudarFiltro={(mudanca) =>
          navigate({ search: (atual) => filtroParaUrl(atual, mudanca), replace: true })
        }
      />
    );
  },
});
