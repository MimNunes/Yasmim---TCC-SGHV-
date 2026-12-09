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
import { useTutores } from '../../hooks/useTutores';
import { mensagemDeErro } from '../../services/api';
import { formatarCpf, formatarTelefone } from '../../utils/formatadores';

export type FiltroLista = { busca: string; pagina: number; inativos: boolean };

type Props = FiltroLista & { onMudarFiltro: (filtro: Partial<FiltroLista>) => void };

const TAMANHO_PAGINA = 20;

export function ResponsaveisLista({ busca, pagina, inativos, onMudarFiltro }: Props) {
  const { data, isLoading, isError, error, refetch, isFetching } = useTutores({
    busca: busca || undefined,
    pagina,
    tamanhoPagina: TAMANHO_PAGINA,
    incluirInativos: inativos,
  });

  return (
    <>
      <PageHeader
        icone="👤"
        titulo="Responsáveis"
        subtitulo="Tutores dos pacientes atendidos pela clínica"
        acoes={
          <Link to="/cadastros/responsaveis/novo" className={buttonVariants()}>
            + Novo responsável
          </Link>
        }
      />

      <BuscaLista
        busca={busca}
        incluirInativos={inativos}
        placeholder="Buscar por nome, CPF ou telefone"
        onMudar={(f) => onMudarFiltro({ busca: f.busca, inativos: f.incluirInativos, pagina: 1 })}
      />

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}

      {data && (
        <div className={`rounded-3xl bg-surface p-2 ${isFetching ? 'opacity-70' : ''}`}>
          {data.itens.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              {busca
                ? 'Nenhum responsável encontrado para esta busca.'
                : 'Nenhum responsável cadastrado.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nome</th>
                    <th className="px-4 py-3 font-medium">CPF</th>
                    <th className="px-4 py-3 font-medium">Telefone</th>
                    <th className="px-4 py-3 font-medium">Cidade/UF</th>
                    <th className="px-4 py-3 text-center font-medium">Pacientes</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.itens.map((t) => (
                    <tr key={t.id} className="border-t border-divider hover:bg-surface-muted">
                      <td className="px-4 py-3">
                        <Link
                          to="/cadastros/responsaveis/$id"
                          params={{ id: String(t.id) }}
                          className="font-medium hover:text-primary-dark hover:underline"
                        >
                          {t.nome}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatarCpf(t.cpf)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatarTelefone(t.telefone)}
                      </td>
                      <td className="px-4 py-3">{[t.cidade, t.uf].filter(Boolean).join('/')}</td>
                      <td className="px-4 py-3 text-center">{t.quantidadeAnimais}</td>
                      <td className="px-4 py-3">
                        <BadgeSituacao ativo={t.ativo} />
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
