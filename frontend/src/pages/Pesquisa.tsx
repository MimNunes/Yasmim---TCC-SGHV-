import { Link } from '@tanstack/react-router';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { tv } from 'tailwind-variants';
import { Button } from '../components/Button';
import { BadgeExame, ExamesPaciente } from '../components/ExamesPaciente';
import { HistoricoClinico } from '../components/HistoricoClinico';
import { inputTextVariants } from '../components/InputText';
import { BadgeSituacao, Carregando, ErroCarregamento } from '../components/ui';
import { useAnimais, useAnimal } from '../hooks/useAnimais';
import { useAuth } from '../hooks/useAuth';
import { useExames } from '../hooks/useExames';
import { useVeterinarios } from '../hooks/usePainel';
import { useTutor, useTutores } from '../hooks/useTutores';
import { SEXO_ROTULO } from '../models/animal';
import { iconeExame } from '../models/exame';
import { mensagemDeErro } from '../services/api';
import type { Veterinario } from '../services/painel';
import {
  formatarCpf,
  formatarData,
  formatarDataDeInstante,
  formatarPeso,
  formatarTelefone,
  idade,
} from '../utils/formatadores';
import { DetalheExame } from './exames/DetalheExame';

// Pesquisa global (RF14) — protótipo Latex/imagens/Diagramas/Pesquisa.png.

export type Categoria = 'pacientes' | 'responsaveis' | 'veterinarios' | 'exames';

const CATEGORIAS: { valor: Categoria | null; rotulo: string; icone: string }[] = [
  { valor: 'pacientes', rotulo: 'Pacientes', icone: '🐾' },
  { valor: 'responsaveis', rotulo: 'Responsáveis', icone: '👤' },
  { valor: 'veterinarios', rotulo: 'Veterinários', icone: '🩺' },
  { valor: 'exames', rotulo: 'Exames', icone: '🔬' },
  // TODO: consultas (RF03) — busca por consultas ainda não implementada (RF14).
  { valor: null, rotulo: 'Consultas', icone: '🗓️' },
];

const LIMITE = 20;

type Props = {
  q: string;
  categoria: Categoria;
  onBuscar: (filtro: { q: string; categoria: Categoria }) => void;
};

export function Pesquisa({ q, categoria, onBuscar }: Props) {
  const [texto, setTexto] = useState(q);
  const idCampo = useId();

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    onBuscar({ q: texto.trim(), categoria });
  };

  return (
    <main className="flex-1 p-4 md:p-6">
      <header className="mb-4">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <span aria-hidden="true">🔍</span> Pesquisa
        </h1>
        <p className="mt-1 text-sm text-muted">
          Busca global de pacientes, responsáveis, veterinários e exames
        </p>
      </header>

      <search>
        <form
          onSubmit={enviar}
          className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm sm:flex-row"
        >
          <label htmlFor={idCampo} className="sr-only">
            Termo de busca
          </label>
          <input
            id={idCampo}
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="🔍 Buscar por nome, CPF, espécie, raça, microchip…"
            className={inputTextVariants({ className: 'flex-1' })}
          />
          <Button type="submit" size="md" className="sm:w-40">
            Pesquisar
          </Button>
        </form>
      </search>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">Filtrar por:</span>
        {CATEGORIAS.map((c) =>
          c.valor ? (
            <button
              key={c.rotulo}
              type="button"
              aria-pressed={categoria === c.valor}
              onClick={() => onBuscar({ q, categoria: c.valor as Categoria })}
              className={chipVariants({ ativo: categoria === c.valor })}
            >
              <span aria-hidden="true">{c.icone}</span> {c.rotulo}
            </button>
          ) : (
            <span
              key={c.rotulo}
              aria-disabled="true"
              title="Em breve"
              className={chipVariants({ desabilitado: true })}
            >
              <span aria-hidden="true">{c.icone}</span> {c.rotulo}
              <span className="sr-only"> (em breve)</span>
            </span>
          ),
        )}
      </div>

      {q.length < 2 ? (
        <p className="mt-10 text-center text-sm text-muted">
          Digite pelo menos 2 caracteres e clique em Pesquisar.
        </p>
      ) : (
        <Resultados key={`${categoria}-${q}`} q={q} categoria={categoria} />
      )}
    </main>
  );
}

const chipVariants = tv({
  base: 'inline-flex items-center gap-1 rounded-full border px-3 py-1.5',
  variants: {
    ativo: {
      true: 'border-primary bg-primary-soft font-semibold text-primary-dark',
      false: 'cursor-pointer border-border bg-surface text-muted hover:bg-surface-muted',
    },
    desabilitado: { true: 'cursor-not-allowed border-border bg-surface text-placeholder' },
  },
});

// Lista + painel de detalhe. `key` no pai: nova busca recomeça com o primeiro resultado selecionado.
function Resultados({ q, categoria }: { q: string; categoria: Categoria }) {
  if (categoria === 'responsaveis') return <ResultadosResponsaveis q={q} />;
  if (categoria === 'veterinarios') return <ResultadosVeterinarios q={q} />;
  if (categoria === 'exames') return <ResultadosExames q={q} />;
  return <ResultadosPacientes q={q} />;
}

// ---------- Pacientes ----------

const ICONE_ESPECIE: Record<string, string> = {
  canina: '🐕',
  cao: '🐕',
  felina: '🐈',
  gato: '🐈',
  ave: '🐦',
  roedor: '🐹',
  reptil: '🦎',
  equina: '🐴',
  bovina: '🐄',
};

const iconeEspecie = (especie: string) =>
  ICONE_ESPECIE[
    especie
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
  ] ?? '🐾';

function ResultadosPacientes({ q }: { q: string }) {
  const { data, isLoading, isError, error } = useAnimais({ busca: q, tamanhoPagina: LIMITE });
  const [selecionado, setSelecionado] = useState<number>();
  const idAtual = selecionado ?? data?.itens[0]?.id;

  return (
    <Layout
      titulo="🐾 Pacientes encontrados"
      total={data?.total}
      q={q}
      carregando={isLoading}
      erro={isError ? mensagemDeErro(error) : undefined}
      lista={data?.itens.map((a) => (
        <ItemResultado
          key={a.id}
          selecionado={a.id === idAtual}
          onSelecionar={() => setSelecionado(a.id)}
          icone={iconeEspecie(a.especie)}
          titulo={a.nome}
          colunas={[[a.especie, a.raca].filter(Boolean).join(' · '), a.tutorNome]}
          ativo={a.ativo}
        />
      ))}
      detalhe={idAtual && <PainelPaciente id={idAtual} />}
    />
  );
}

function PainelPaciente({ id }: { id: number }) {
  const { data: a, isLoading } = useAnimal(id);
  const { temPerfil } = useAuth();
  if (isLoading || !a) return <Carregando />;

  return (
    <Painel
      icone={iconeEspecie(a.especie)}
      titulo={a.nome}
      subtitulo={[a.raca, idade(a.dataNascimento), SEXO_ROTULO[a.sexo]].filter(Boolean).join(' · ')}
      ativo={a.ativo}
      abas={['Dados', 'Histórico', 'Exames', 'Financeiro']}
      historico={<HistoricoClinico animalId={a.id} limite={5} />}
      exames={<ExamesPaciente animalId={a.id} limite={5} />}
      dados={[
        ['Tutor', `${a.tutorNome} · ${formatarTelefone(a.tutorTelefone)}`],
        ['Espécie', [a.especie, a.raca].filter(Boolean).join(' · ')],
        ['Peso', formatarPeso(a.peso)],
        ['Data de nascimento', formatarData(a.dataNascimento)],
        ['Microchip', a.microchip],
        ['Alergias', a.alergias],
      ]}
      acoes={
        <>
          <Link
            to="/cadastros/pacientes/$id"
            params={{ id: String(a.id) }}
            className={acaoVariants({ cor: 'principal' })}
          >
            📋 Ver cadastro completo
          </Link>
          {a.ativo && (
            <Link
              to="/agenda/nova"
              search={{ animalId: a.id }}
              className={acaoVariants({ cor: 'secundaria' })}
            >
              🗓️ Agendar consulta
            </Link>
          )}
          {/* Solicitar exame é do veterinário (RF15). */}
          {a.ativo && temPerfil('Veterinario') && (
            <Link
              to="/exames/solicitar"
              search={{ animalId: a.id }}
              className={acaoVariants({ cor: 'info' })}
            >
              🔬 Solicitar exame
            </Link>
          )}
        </>
      }
    />
  );
}

// ---------- Responsáveis ----------

function ResultadosResponsaveis({ q }: { q: string }) {
  const { data, isLoading, isError, error } = useTutores({ busca: q, tamanhoPagina: LIMITE });
  const [selecionado, setSelecionado] = useState<number>();
  const idAtual = selecionado ?? data?.itens[0]?.id;

  return (
    <Layout
      titulo="👤 Responsáveis encontrados"
      total={data?.total}
      q={q}
      carregando={isLoading}
      erro={isError ? mensagemDeErro(error) : undefined}
      lista={data?.itens.map((t) => (
        <ItemResultado
          key={t.id}
          selecionado={t.id === idAtual}
          onSelecionar={() => setSelecionado(t.id)}
          icone="👤"
          titulo={t.nome}
          colunas={[formatarCpf(t.cpf), `${t.quantidadeAnimais} paciente(s)`]}
          ativo={t.ativo}
        />
      ))}
      detalhe={idAtual && <PainelResponsavel id={idAtual} />}
    />
  );
}

function PainelResponsavel({ id }: { id: number }) {
  const { data: t, isLoading } = useTutor(id);
  if (isLoading || !t) return <Carregando />;

  return (
    <Painel
      icone="👤"
      titulo={t.nome}
      subtitulo={`CPF ${formatarCpf(t.cpf)}`}
      ativo={t.ativo}
      abas={['Dados', 'Histórico', 'Financeiro']}
      dados={[
        ['Telefone', formatarTelefone(t.telefone)],
        ['E-mail', t.email],
        ['Cidade/UF', [t.cidade, t.uf].filter(Boolean).join('/')],
        ['Pacientes', t.animais.map((a) => a.nome).join(', ')],
      ]}
      acoes={
        <>
          <Link
            to="/cadastros/responsaveis/$id"
            params={{ id: String(t.id) }}
            className={acaoVariants({ cor: 'principal' })}
          >
            📋 Ver cadastro completo
          </Link>
          {t.ativo && (
            <Link
              to="/cadastros/pacientes/novo"
              search={{ tutorId: t.id }}
              className={acaoVariants({ cor: 'secundaria' })}
            >
              🐾 Novo paciente
            </Link>
          )}
        </>
      }
    />
  );
}

// ---------- Exames (RF15) ----------

// Por nome do exame, do paciente, do responsável ou CPF do responsável.
function ResultadosExames({ q }: { q: string }) {
  const { data, isLoading, isError, error } = useExames({ busca: q, tamanhoPagina: LIMITE });
  const [selecionado, setSelecionado] = useState<number>();
  const idAtual = selecionado ?? data?.itens[0]?.id;

  return (
    <Layout
      titulo="🔬 Exames encontrados"
      total={data?.total}
      q={q}
      carregando={isLoading}
      erro={isError ? mensagemDeErro(error) : undefined}
      lista={data?.itens.map((e) => (
        <ItemResultado
          key={e.id}
          selecionado={e.id === idAtual}
          onSelecionar={() => setSelecionado(e.id)}
          icone={iconeExame(e.tipo, e.categoria)}
          titulo={e.tipo}
          colunas={[
            e.animalNome,
            `${e.veterinarioNome} · ${formatarDataDeInstante(e.dataSolicitacao)}`,
          ]}
          selo={<BadgeExame exame={e} />}
        />
      ))}
      detalhe={idAtual && <DetalheExame key={idAtual} id={idAtual} />}
    />
  );
}

// ---------- Veterinários ----------

// A lista de veterinários ativos é curta: filtra no navegador.
function ResultadosVeterinarios({ q }: { q: string }) {
  const { data, isLoading, isError, error } = useVeterinarios();
  const termo = q.toLowerCase();
  const encontrados = data?.filter((v) =>
    [v.nome, v.crmv, v.especialidade].some((c) => c?.toLowerCase().includes(termo)),
  );
  const [selecionado, setSelecionado] = useState<number>();
  const atual = encontrados?.find((v) => v.id === selecionado) ?? encontrados?.[0];

  return (
    <Layout
      titulo="🩺 Veterinários encontrados"
      total={encontrados?.length}
      q={q}
      carregando={isLoading}
      erro={isError ? mensagemDeErro(error) : undefined}
      lista={encontrados?.map((v) => (
        <ItemResultado
          key={v.id}
          selecionado={v.id === atual?.id}
          onSelecionar={() => setSelecionado(v.id)}
          icone="🩺"
          titulo={v.nome}
          colunas={[v.especialidade ?? '', v.crmv ?? '']}
          ativo
        />
      ))}
      detalhe={atual && <PainelVeterinario veterinario={atual} />}
    />
  );
}

function PainelVeterinario({ veterinario: v }: { veterinario: Veterinario }) {
  const { temPerfil } = useAuth();
  return (
    <Painel
      icone="🩺"
      titulo={v.nome}
      subtitulo={v.especialidade ?? 'Veterinário(a)'}
      ativo
      abas={['Dados', 'Agenda']}
      dados={[
        ['CRMV', v.crmv],
        ['Especialidade', v.especialidade],
      ]}
      acoes={
        temPerfil('Administrador') && (
          <Link
            to="/cadastros/funcionarios/$id"
            params={{ id: String(v.id) }}
            className={acaoVariants({ cor: 'principal' })}
          >
            📋 Ver cadastro completo
          </Link>
        )
      }
    />
  );
}

// ---------- Estrutura comum ----------

function Layout({
  titulo,
  total,
  q,
  carregando,
  erro,
  lista,
  detalhe,
}: {
  titulo: string;
  total?: number;
  q: string;
  carregando: boolean;
  erro?: string;
  lista?: ReactNode[];
  detalhe: ReactNode;
}) {
  if (carregando) return <Carregando texto="Pesquisando…" />;
  if (erro)
    return (
      <div className="mt-6">
        <ErroCarregamento mensagem={erro} />
      </div>
    );

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section aria-label="Resultados">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">{titulo}</h2>
          <p role="status" className="text-xs text-muted">
            {total === 1 ? '1 resultado' : `${total ?? 0} resultados`} para “{q}”
            {total !== undefined && total > LIMITE && ` (mostrando ${LIMITE})`}
          </p>
        </div>
        {lista && lista.length > 0 ? (
          <ul className="flex flex-col gap-2">{lista}</ul>
        ) : (
          <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">
            Nada encontrado. Tente outro termo ou outra categoria.
          </p>
        )}
      </section>
      {lista && lista.length > 0 && <section aria-label="Detalhe">{detalhe}</section>}
    </div>
  );
}

function ItemResultado({
  selecionado,
  onSelecionar,
  icone,
  titulo,
  colunas,
  ativo = true,
  selo,
}: {
  selecionado: boolean;
  onSelecionar: () => void;
  icone: string;
  titulo: string;
  colunas: string[];
  ativo?: boolean;
  // Selo próprio (ex.: situação do exame) no lugar de Ativo/Inativo.
  selo?: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelecionar}
        aria-current={selecionado}
        className={`grid w-full cursor-pointer grid-cols-[auto_1fr_1fr_auto] items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 text-left text-sm transition-colors ${
          selecionado ? 'border-primary bg-primary-soft' : 'border-transparent hover:border-border'
        }`}
      >
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-full bg-surface-muted"
        >
          {icone}
        </span>
        <span className="font-semibold">{titulo}</span>
        <span className="hidden flex-col text-xs text-muted sm:flex">
          {colunas.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </span>
        {selo ?? <BadgeSituacao ativo={ativo} />}
      </button>
    </li>
  );
}

const acaoVariants = tv({
  base: 'flex h-10 w-full items-center justify-center rounded-xl text-sm font-semibold',
  variants: {
    cor: {
      principal: 'bg-primary text-on-brand hover:bg-primary-hover',
      secundaria: 'border border-primary bg-primary-soft text-primary-dark hover:bg-primary/20',
      info: 'border border-info/30 bg-info-soft text-info',
    },
  },
});

function Painel({
  icone,
  titulo,
  subtitulo,
  ativo,
  abas,
  dados,
  acoes,
  historico,
  exames,
}: {
  icone: string;
  titulo: string;
  subtitulo: string;
  ativo: boolean;
  abas: string[];
  dados: [string, string | null | undefined][];
  acoes: ReactNode;
  // Aba "Histórico" (RF04); sem ela, a aba aparece desabilitada.
  historico?: ReactNode;
  // Aba "Exames" (RF15).
  exames?: ReactNode;
}) {
  const [abaAtual, setAbaAtual] = useState('Dados');
  const disponivel = (aba: string) =>
    aba === 'Dados' || (aba === 'Histórico' && !!historico) || (aba === 'Exames' && !!exames);

  return (
    <article className="overflow-hidden rounded-2xl bg-surface shadow-sm lg:sticky lg:top-20">
      <header className="flex items-center gap-3 bg-primary-soft p-4">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-full bg-surface text-xl"
        >
          {icone}
        </span>
        <div className="flex-1">
          <h2 className="text-lg font-bold">{titulo}</h2>
          <p className="text-xs text-muted">{subtitulo}</p>
        </div>
        <BadgeSituacao ativo={ativo} />
      </header>

      {/* "Dados", "Histórico" e "Exames" (pacientes) têm conteúdo; as demais dependem de módulos futuros. */}
      <div
        role="tablist"
        aria-label="Seções"
        className="flex gap-2 border-b border-divider px-4 py-3"
      >
        {abas.map((aba) => (
          <button
            key={aba}
            type="button"
            role="tab"
            aria-selected={aba === abaAtual}
            aria-disabled={!disponivel(aba)}
            disabled={!disponivel(aba)}
            title={disponivel(aba) ? undefined : 'Em breve'}
            onClick={() => setAbaAtual(aba)}
            className={`rounded-lg px-3 py-1 text-xs ${
              aba === abaAtual
                ? 'bg-primary font-semibold text-on-brand'
                : disponivel(aba)
                  ? 'border border-border text-foreground hover:bg-surface-muted'
                  : 'border border-border text-placeholder'
            }`}
          >
            {aba}
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-label={abaAtual}>
        {abaAtual === 'Histórico' ? (
          <div className="px-4">{historico}</div>
        ) : abaAtual === 'Exames' ? (
          <div className="px-4">{exames}</div>
        ) : (
          <dl className="divide-y divide-divider px-4 text-sm">
            {dados.map(([rotulo, valor]) => (
              <div key={rotulo} className="grid grid-cols-[9rem_1fr] gap-2 py-2.5">
                <dt className="text-muted">{rotulo}</dt>
                <dd>{valor || <span className="text-placeholder">—</span>}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {acoes && (
        <div className="flex flex-col gap-2 p-4">
          <h3 className="text-xs font-semibold">Ações rápidas</h3>
          {acoes}
        </div>
      )}
    </article>
  );
}
