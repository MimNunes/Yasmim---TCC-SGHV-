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
import { useAnimais } from '../../hooks/useAnimais';
import { SEXO_ROTULO } from '../../models/animal';
import { mensagemDeErro } from '../../services/api';
import { idade } from '../../utils/formatadores';
import type { FiltroLista } from '../responsaveis/ResponsaveisLista';

type Props = FiltroLista & { onMudarFiltro: (filtro: Partial<FiltroLista>) => void };

const TAMANHO_PAGINA = 20;

export function PacientesLista({ busca, pagina, inativos, onMudarFiltro }: Props) {
  const { data, isLoading, isError, error, refetch, isFetching } = useAnimais({
    busca: busca || undefined,
    pagina,
    tamanhoPagina: TAMANHO_PAGINA,
    incluirInativos: inativos,
  });

  return (
    <>
      <PageHeader
        icone="🐾"
        titulo="Pacientes"
        subtitulo="Animais cadastrados na clínica"
        acoes={
          <Link to="/cadastros/pacientes/novo" className={buttonVariants()}>
            + Novo paciente
          </Link>
        }
      />

      <BuscaLista
        busca={busca}
        incluirInativos={inativos}
        placeholder="Buscar por nome, espécie, raça, microchip ou responsável"
        onMudar={(f) => onMudarFiltro({ busca: f.busca, inativos: f.incluirInativos, pagina: 1 })}
      />

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}

      {data && (
        <div className={`rounded-3xl bg-surface p-2 ${isFetching ? 'opacity-70' : ''}`}>
          {data.itens.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              {busca
                ? 'Nenhum paciente encontrado para esta busca.'
                : 'Nenhum paciente cadastrado.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nome</th>
                    <th className="px-4 py-3 font-medium">Espécie / Raça</th>
                    <th className="px-4 py-3 font-medium">Sexo</th>
                    <th className="px-4 py-3 font-medium">Idade</th>
                    <th className="px-4 py-3 font-medium">Responsável</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.itens.map((a) => (
                    <tr key={a.id} className="border-t border-divider hover:bg-surface-muted">
                      <td className="px-4 py-3">
                        <Link
                          to="/cadastros/pacientes/$id"
                          params={{ id: String(a.id) }}
                          className="font-medium hover:text-primary-dark hover:underline"
                        >
                          {a.nome}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {[a.especie, a.raca].filter(Boolean).join(' / ')}
                      </td>
                      <td className="px-4 py-3">{SEXO_ROTULO[a.sexo]}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{idade(a.dataNascimento)}</td>
                      <td className="px-4 py-3">
                        <Link
                          to="/cadastros/responsaveis/$id"
                          params={{ id: String(a.tutorId) }}
                          className="hover:text-primary-dark hover:underline"
                        >
                          {a.tutorNome}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <BadgeSituacao ativo={a.ativo} />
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
