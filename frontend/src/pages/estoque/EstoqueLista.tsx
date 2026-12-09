import { Link } from '@tanstack/react-router';
import { tv } from 'tailwind-variants';
import { BuscaLista } from '../../components/BuscaLista';
import { buttonVariants } from '../../components/Button';
import {
  BadgeSituacao,
  Carregando,
  ErroCarregamento,
  PageHeader,
  Paginacao,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useIndicadoresEstoque, useItensEstoque } from '../../hooks/useEstoque';
import {
  DIAS_ALERTA_VALIDADE,
  type FiltroAlertaEstoque,
  formatarQuantidade,
  type ItemEstoqueResumo,
  TIPO_ITEM_ROTULO,
} from '../../models/estoque';
import { mensagemDeErro } from '../../services/api';
import { formatarData } from '../../utils/formatadores';

// Estoque de medicamentos e insumos (RF07) — bloco "SuperVet" do protótipo da tela inicial. Sem protótipo
// próprio: segue o padrão das listas de cadastro.

export type FiltroEstoqueUrl = {
  busca: string;
  pagina: number;
  inativos: boolean;
  alerta?: FiltroAlertaEstoque;
};

type Props = FiltroEstoqueUrl & { onMudarFiltro: (mudanca: Partial<FiltroEstoqueUrl>) => void };

const TAMANHO_PAGINA = 20;

const FILTROS: { valor?: FiltroAlertaEstoque; rotulo: string }[] = [
  { rotulo: 'Todos' },
  { valor: 'AbaixoDoMinimo', rotulo: 'Abaixo do mínimo' },
  { valor: 'Vencendo', rotulo: `Vencendo em ${DIAS_ALERTA_VALIDADE} dias` },
  { valor: 'Vencidos', rotulo: 'Com lote vencido' },
];

export function EstoqueLista({ busca, pagina, inativos, alerta, onMudarFiltro }: Props) {
  const { temPerfil } = useAuth();
  const { data, isLoading, isError, error, refetch, isFetching } = useItensEstoque({
    busca: busca || undefined,
    pagina,
    tamanhoPagina: TAMANHO_PAGINA,
    incluirInativos: inativos,
    alerta,
  });

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="💊"
        titulo="Estoque"
        subtitulo="Medicamentos e insumos, com alertas de estoque mínimo e de validade"
        acoes={
          temPerfil('Administrador', 'Atendente') && (
            <Link to="/estoque/novo" className={buttonVariants()}>
              + Novo item
            </Link>
          )
        }
      />

      <Indicadores alerta={alerta} onFiltrar={(a) => onMudarFiltro({ alerta: a, pagina: 1 })} />

      <BuscaLista
        busca={busca}
        incluirInativos={inativos}
        placeholder="Buscar por nome ou princípio ativo"
        onMudar={(f) => onMudarFiltro({ busca: f.busca, inativos: f.incluirInativos, pagina: 1 })}
      />

      <fieldset className="mb-4 flex flex-wrap gap-2 text-xs">
        <legend className="sr-only">Filtrar por alerta</legend>
        {FILTROS.map((f) => (
          <button
            key={f.rotulo}
            type="button"
            aria-pressed={alerta === f.valor}
            onClick={() => onMudarFiltro({ alerta: f.valor, pagina: 1 })}
            className={filtroVariants({ ativo: alerta === f.valor })}
          >
            {f.rotulo}
          </button>
        ))}
      </fieldset>

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}

      {data && (
        <div className={`rounded-3xl bg-surface p-2 ${isFetching ? 'opacity-70' : ''}`}>
          {data.itens.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              {busca || alerta
                ? 'Nenhum item encontrado com estes filtros.'
                : 'Nenhum item cadastrado.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Item</th>
                    <th className="px-4 py-3 font-medium">Tipo</th>
                    <th className="px-4 py-3 font-medium">Disponível</th>
                    <th className="px-4 py-3 font-medium">Mínimo</th>
                    <th className="px-4 py-3 font-medium">Próxima validade</th>
                    <th className="px-4 py-3 font-medium">Alertas</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.itens.map((i) => (
                    <tr key={i.id} className="border-t border-divider hover:bg-surface-muted">
                      <td className="px-4 py-3">
                        <Link
                          to="/estoque/$id"
                          params={{ id: String(i.id) }}
                          className="font-medium hover:text-primary-dark hover:underline"
                        >
                          {i.nome}
                          {i.concentracao && ` ${i.concentracao}`}
                        </Link>
                        {i.principioAtivo && (
                          <span className="block text-xs text-muted">{i.principioAtivo}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{TIPO_ITEM_ROTULO[i.tipo]}</td>
                      <td
                        className={`px-4 py-3 whitespace-nowrap font-semibold ${i.abaixoDoMinimo ? 'text-danger' : ''}`}
                      >
                        {formatarQuantidade(i.disponivel, i.unidade)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {formatarQuantidade(i.estoqueMinimo)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {i.proximaValidade ? formatarData(i.proximaValidade) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Alertas item={i} />
                      </td>
                      <td className="px-4 py-3">
                        <BadgeSituacao ativo={i.ativo} />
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
    </main>
  );
}

export const alertaVariants = tv({
  base: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
  variants: {
    tom: {
      perigo: 'bg-danger-soft text-danger',
      atencao: 'bg-warning-soft text-warning',
      ok: 'bg-primary-soft text-primary-dark',
    },
  },
});

function Alertas({ item: i }: { item: ItemEstoqueResumo }) {
  const alertas = [
    i.abaixoDoMinimo && (
      <span key="minimo" className={alertaVariants({ tom: 'perigo' })}>
        {i.disponivel === 0 ? 'Sem estoque' : 'Abaixo do mínimo'}
      </span>
    ),
    i.vencido > 0 && (
      <span key="vencido" className={alertaVariants({ tom: 'perigo' })}>
        Lote vencido
      </span>
    ),
    i.lotesVencendo > 0 && (
      <span key="vencendo" className={alertaVariants({ tom: 'atencao' })}>
        Vencendo
      </span>
    ),
  ].filter(Boolean);

  return alertas.length ? (
    <span className="flex flex-wrap gap-1">{alertas}</span>
  ) : (
    <span className="text-xs text-placeholder">—</span>
  );
}

function Indicadores({
  alerta,
  onFiltrar,
}: {
  alerta?: FiltroAlertaEstoque;
  onFiltrar: (alerta?: FiltroAlertaEstoque) => void;
}) {
  const { data, isError } = useIndicadoresEstoque();
  const valor = (n?: number) => (isError ? '!' : (n?.toLocaleString('pt-BR') ?? '…'));

  const cartoes: {
    rotulo: string;
    legenda: string;
    valor: string;
    filtro?: FiltroAlertaEstoque;
    destaque?: boolean;
  }[] = [
    { rotulo: 'Itens ativos', legenda: 'medicamentos e insumos', valor: valor(data?.itensAtivos) },
    {
      rotulo: 'Abaixo do mínimo',
      legenda: 'repor estoque',
      valor: valor(data?.abaixoDoMinimo),
      filtro: 'AbaixoDoMinimo',
      destaque: !!data?.abaixoDoMinimo,
    },
    {
      rotulo: 'Lotes vencendo',
      legenda: `nos próximos ${DIAS_ALERTA_VALIDADE} dias`,
      valor: valor(data?.lotesVencendo),
      filtro: 'Vencendo',
    },
    {
      rotulo: 'Lotes vencidos',
      legenda: 'descartar',
      valor: valor(data?.lotesVencidos),
      filtro: 'Vencidos',
      destaque: !!data?.lotesVencidos,
    },
  ];

  return (
    <section
      aria-label="Indicadores do estoque"
      className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {cartoes.map((c) => (
        <button
          key={c.rotulo}
          type="button"
          aria-pressed={c.filtro ? alerta === c.filtro : alerta === undefined}
          onClick={() => onFiltrar(c.filtro)}
          className={`cursor-pointer rounded-2xl border bg-surface p-4 text-left shadow-sm hover:border-primary ${
            (c.filtro ? alerta === c.filtro : alerta === undefined)
              ? 'border-primary'
              : 'border-transparent'
          }`}
        >
          <span className="block text-xs text-muted">{c.rotulo}</span>
          <span className={`mt-1 block text-2xl font-bold ${c.destaque ? 'text-danger' : ''}`}>
            {c.valor}
          </span>
          <span className="block text-xs text-muted">{c.legenda}</span>
        </button>
      ))}
    </section>
  );
}

const filtroVariants = tv({
  base: 'cursor-pointer rounded-full border px-3 py-1',
  variants: {
    ativo: {
      true: 'border-primary bg-primary font-semibold text-on-brand',
      false: 'border-border bg-surface text-muted hover:bg-surface-muted',
    },
  },
});
