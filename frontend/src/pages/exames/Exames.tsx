import { Link } from '@tanstack/react-router';
import { useEffect, useId, useState } from 'react';
import { tv } from 'tailwind-variants';
import { buttonVariants } from '../../components/Button';
import { BadgeExame } from '../../components/ExamesPaciente';
import { inputTextVariants } from '../../components/InputText';
import { Carregando, ErroCarregamento, Paginacao } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useExames, useIndicadoresExames } from '../../hooks/useExames';
import { type FiltroSituacaoExame, iconeExame } from '../../models/exame';
import { mensagemDeErro } from '../../services/api';
import { formatarDataDeInstante } from '../../utils/formatadores';
import { DetalheExame } from './DetalheExame';

// Gestão de exames (RF15) — protótipo Latex/imagens/Diagramas/exames.jpeg.

export type FiltroExamesUrl = {
  busca: string;
  situacao?: FiltroSituacaoExame;
  pagina: number;
  id?: number;
};

const FILTROS: { valor?: FiltroSituacaoExame; rotulo: string }[] = [
  { rotulo: 'Todos' },
  { valor: 'Aguardando', rotulo: 'Aguardando' },
  { valor: 'Concluidos', rotulo: 'Concluídos' },
  { valor: 'Alterados', rotulo: 'Alterados' },
  { valor: 'Cancelados', rotulo: 'Cancelados' },
];

const TAMANHO_PAGINA = 20;

type Props = FiltroExamesUrl & { onMudar: (mudanca: Partial<FiltroExamesUrl>) => void };

export function Exames({ busca, situacao, pagina, id, onMudar }: Props) {
  const { temPerfil } = useAuth();
  // Só o veterinário solicita (mesma regra do ExamesController).
  const veterinario = temPerfil('Veterinario');

  return (
    <main className="flex-1 p-4 md:p-6 print:p-0">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold">
            <span aria-hidden="true">🔬</span> Exames
          </h1>
          <p className="mt-1 text-sm text-muted">
            Solicitação e resultados de exames laboratoriais e de imagem
          </p>
        </div>
        {veterinario && (
          <Link to="/exames/solicitar" className={buttonVariants()}>
            + Solicitar exame
          </Link>
        )}
      </header>

      <Indicadores />

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <ListaExames busca={busca} situacao={situacao} pagina={pagina} id={id} onMudar={onMudar} />
        <section aria-label="Detalhe do exame" className="min-w-0">
          {id ? (
            <DetalheExame key={id} id={id} />
          ) : (
            <p className="rounded-2xl bg-surface p-10 text-center text-sm text-muted print:hidden">
              Selecione um exame na lista para ver os detalhes e os resultados.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

function Indicadores() {
  const { data, isError } = useIndicadoresExames();
  const valor = (n?: number) => (isError ? '!' : (n?.toLocaleString('pt-BR') ?? '…'));

  return (
    <section
      aria-label="Indicadores de exames"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:hidden"
    >
      <Cartao
        icone="🔬"
        rotulo="Total este mês"
        valor={valor(data?.totalMes)}
        legenda="exames solicitados"
      />
      <Cartao
        icone="⏳"
        rotulo="Aguardando"
        valor={valor(data?.aguardando)}
        legenda="em processamento"
      />
      <Cartao
        icone="✅"
        rotulo="Concluídos"
        valor={valor(data?.concluidosMes)}
        legenda="resultados no mês"
      />
      <Cartao
        icone="⚠️"
        rotulo="Alterados"
        valor={valor(data?.alteradosMes)}
        legenda="requerem atenção"
        destaque
      />
    </section>
  );
}

function Cartao({
  icone,
  rotulo,
  valor,
  legenda,
  destaque = false,
}: {
  icone: string;
  rotulo: string;
  valor: string;
  legenda: string;
  destaque?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-sm">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <span aria-hidden="true">{icone}</span> {rotulo}
      </p>
      <p className={`mt-1 text-2xl font-bold ${destaque ? 'text-danger' : ''}`}>{valor}</p>
      <p className="text-xs text-muted">{legenda}</p>
    </div>
  );
}

function ListaExames({ busca, situacao, pagina, id, onMudar }: Props) {
  const [texto, setTexto] = useState(busca);
  const idBusca = useId();
  const buscaAtrasada = useDebounce(texto.trim());

  // Leva a busca digitada para a URL depois do debounce. Selecionar um exame também só mexe na URL
  // desta mesma página (as mudanças se somam), então não há navegação a ser cancelada aqui.
  useEffect(() => {
    if (buscaAtrasada !== busca) onMudar({ busca: buscaAtrasada, pagina: 1 });
  }, [buscaAtrasada, busca, onMudar]);

  const { data, isLoading, isError, error, refetch } = useExames({
    busca: busca || undefined,
    situacao,
    pagina,
    tamanhoPagina: TAMANHO_PAGINA,
  });

  return (
    <section
      aria-label="Lista de exames"
      className="flex flex-col gap-3 self-start rounded-2xl bg-surface p-4 shadow-sm print:hidden"
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <span aria-hidden="true">📋</span> Exames
      </h2>
      <search>
        <label htmlFor={idBusca} className="sr-only">
          Buscar por paciente, responsável ou exame
        </label>
        <input
          id={idBusca}
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="🔍 Buscar por paciente ou exame…"
          className={inputTextVariants()}
        />
      </search>

      <fieldset className="flex flex-wrap gap-2 text-xs">
        <legend className="sr-only">Filtrar por situação</legend>
        {FILTROS.map((f) => (
          <button
            key={f.rotulo}
            type="button"
            aria-pressed={situacao === f.valor}
            onClick={() => onMudar({ situacao: f.valor, pagina: 1 })}
            className={filtroVariants({ ativo: situacao === f.valor })}
          >
            {f.rotulo}
          </button>
        ))}
      </fieldset>

      {isLoading ? (
        <Carregando />
      ) : isError ? (
        <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />
      ) : !data?.itens.length ? (
        <p className="py-8 text-center text-sm text-muted">
          {busca ? `Nenhum exame encontrado para “${busca}”.` : 'Nenhum exame nesta situação.'}
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {data.itens.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  aria-current={e.id === id}
                  onClick={() => onMudar({ id: e.id })}
                  className={itemVariants({ selecionado: e.id === id })}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted"
                  >
                    {iconeExame(e.tipo, e.categoria)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{e.tipo}</span>
                    <span className="block truncate text-xs text-muted">
                      {[e.animalNome, e.animalRaca ?? e.animalEspecie].join(' · ')}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {e.veterinarioNome} · {formatarDataDeInstante(e.dataSolicitacao)}
                    </span>
                  </span>
                  <BadgeExame exame={e} />
                </button>
              </li>
            ))}
          </ul>
          <Paginacao
            pagina={pagina}
            tamanhoPagina={TAMANHO_PAGINA}
            total={data.total}
            onMudar={(p) => onMudar({ pagina: p })}
          />
        </>
      )}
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

const itemVariants = tv({
  base: 'flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
  variants: {
    selecionado: {
      true: 'border-primary bg-info-soft',
      false: 'border-border bg-surface hover:bg-surface-muted',
    },
  },
});
