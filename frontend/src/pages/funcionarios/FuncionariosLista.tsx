import { Link } from '@tanstack/react-router';
import { BuscaLista } from '../../components/BuscaLista';
import { buttonVariants } from '../../components/Button';
import {
  BadgeSituacao,
  Carregando,
  ErroCarregamento,
  PageHeader,
  Paginacao,
} from '../../components/ui';
import { useFuncionarios } from '../../hooks/useFuncionarios';
import { PERFIL_ROTULO, type PerfilFuncionario } from '../../models/funcionario';
import { mensagemDeErro } from '../../services/api';
import { formatarTelefone } from '../../utils/formatadores';
import type { FiltroLista } from '../responsaveis/ResponsaveisLista';

type Props = FiltroLista & {
  onMudarFiltro: (filtro: Partial<FiltroLista>) => void;
  // Fixa o perfil: a página "Veterinários" é esta lista filtrada.
  perfil?: PerfilFuncionario;
};

const TAMANHO_PAGINA = 20;

export function FuncionariosLista({ busca, pagina, inativos, onMudarFiltro, perfil }: Props) {
  const { data, isLoading, isError, error, refetch, isFetching } = useFuncionarios({
    busca: busca || undefined,
    pagina,
    tamanhoPagina: TAMANHO_PAGINA,
    incluirInativos: inativos,
    perfil,
  });
  const veterinarios = perfil === 'Veterinario';

  return (
    <>
      <PageHeader
        icone={veterinarios ? '🩺' : '🪪'}
        titulo={veterinarios ? 'Veterinários' : 'Funcionários'}
        subtitulo={
          veterinarios
            ? 'Funcionários com perfil de veterinário'
            : 'Membros da equipe e seus perfis de acesso'
        }
        acoes={
          <Link to="/cadastros/funcionarios/novo" className={buttonVariants()}>
            + Novo funcionário
          </Link>
        }
      />

      <BuscaLista
        busca={busca}
        incluirInativos={inativos}
        placeholder="Buscar por nome, e-mail, cargo, CPF ou CRMV"
        onMudar={(f) => onMudarFiltro({ busca: f.busca, inativos: f.incluirInativos, pagina: 1 })}
      />

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}

      {data && (
        <div className={`rounded-3xl bg-surface p-2 ${isFetching ? 'opacity-70' : ''}`}>
          {data.itens.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              {busca
                ? 'Nenhum funcionário encontrado para esta busca.'
                : 'Nenhum funcionário cadastrado.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nome</th>
                    <th className="px-4 py-3 font-medium">Cargo</th>
                    <th className="px-4 py-3 font-medium">Perfil</th>
                    <th className="px-4 py-3 font-medium">{veterinarios ? 'CRMV' : 'E-mail'}</th>
                    <th className="px-4 py-3 font-medium">Telefone</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.itens.map((f) => (
                    <tr key={f.id} className="border-t border-divider hover:bg-surface-muted">
                      <td className="px-4 py-3">
                        <Link
                          to="/cadastros/funcionarios/$id"
                          params={{ id: String(f.id) }}
                          className="font-medium hover:text-primary-dark hover:underline"
                        >
                          {f.nome}
                        </Link>
                        {veterinarios && f.especialidade && (
                          <p className="text-xs text-muted">{f.especialidade}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">{f.cargo}</td>
                      <td className="px-4 py-3">{PERFIL_ROTULO[f.perfil]}</td>
                      <td className="px-4 py-3">{veterinarios ? f.crmv : f.email}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatarTelefone(f.telefone)}
                      </td>
                      <td className="px-4 py-3">
                        <BadgeSituacao ativo={f.ativo} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {data && data.total > 0 && (
        <Paginacao
          pagina={data.pagina}
          tamanhoPagina={data.tamanhoPagina}
          total={data.total}
          onMudar={(p) => onMudarFiltro({ pagina: p })}
        />
      )}
    </>
  );
}
