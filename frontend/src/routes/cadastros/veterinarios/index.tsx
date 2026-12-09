import { createFileRoute } from '@tanstack/react-router';
import { ProtectedRoute } from '../../../components/ProtectedRoute';
import { FuncionariosLista } from '../../../pages/funcionarios/FuncionariosLista';
import { filtroDaUrl, filtroListaSchema, filtroParaUrl } from '../../../schemas/filtroLista';

// "Veterinários" do protótipo: a lista de funcionários filtrada pelo perfil Veterinario.
export const Route = createFileRoute('/cadastros/veterinarios/')({
  validateSearch: filtroListaSchema,
  component: function RotaVeterinarios() {
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
      <ProtectedRoute perfis={['Administrador']}>
        <FuncionariosLista
          perfil="Veterinario"
          {...filtroDaUrl(search)}
          onMudarFiltro={(mudanca) =>
            navigate({ search: (atual) => filtroParaUrl(atual, mudanca), replace: true })
          }
        />
      </ProtectedRoute>
    );
  },
});
