import { createFileRoute } from '@tanstack/react-router';
import { PacientesLista } from '../../../pages/pacientes/PacientesLista';
import { filtroDaUrl, filtroListaSchema, filtroParaUrl } from '../../../schemas/filtroLista';

export const Route = createFileRoute('/cadastros/pacientes/')({
  validateSearch: filtroListaSchema,
  component: function RotaPacientes() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <PacientesLista
        {...filtroDaUrl(search)}
        onMudarFiltro={(mudanca) =>
          navigate({ search: (atual) => filtroParaUrl(atual, mudanca), replace: true })
        }
      />
    );
  },
});
