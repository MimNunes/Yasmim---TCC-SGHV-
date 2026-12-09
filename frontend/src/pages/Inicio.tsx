import { Link, useNavigate } from '@tanstack/react-router';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { tv } from 'tailwind-variants';
import { useAuth } from '../hooks/useAuth';
import { useIndicadoresEstoque } from '../hooks/useEstoque';
import { useIndicadores } from '../hooks/usePainel';
import { AppLayout } from '../layouts/AppLayout';
import type { Perfil } from '../models/auth';

// Tela inicial — protótipo Latex/imagens/Diagramas/"tela inicial.png".

const ADM: Perfil = 'Administrador';
const VET: Perfil = 'Veterinario';
const ATD: Perfil = 'Atendente';

type Modulo = {
  nome: string;
  icone: string;
  cor: keyof typeof coresModulo;
  perfis: Perfil[];
  // Sem destino: módulo ainda não implementado (aparece desabilitado).
  para?:
    | '/agenda'
    | '/pesquisa'
    | '/cadastros'
    | '/exames'
    | '/estoque'
    | '/internacoes'
    | '/financeiro';
};

const coresModulo = {
  agenda: 'bg-modulo-agenda',
  pesquisa: 'bg-modulo-pesquisa',
  cadastros: 'bg-modulo-cadastros',
  financeiro: 'bg-modulo-financeiro',
  venda: 'bg-modulo-venda',
  supervet: 'bg-modulo-supervet',
  exames: 'bg-modulo-exames',
  mensagens: 'bg-modulo-mensagens',
  sair: 'bg-modulo-sair',
  configurar: 'bg-modulo-configurar',
  internacao: 'bg-modulo-internacao',
  fila: 'bg-modulo-fila',
} as const;

// Blocos visíveis por perfil (RN18). Mesmo critério de MODULOS_DO_PERFIL, nos nomes do protótipo.
const MODULOS_PRINCIPAIS: Modulo[] = [
  { nome: 'Agenda', icone: '🗓️', cor: 'agenda', perfis: [ADM, VET, ATD], para: '/agenda' },
  { nome: 'Pesquisa', icone: '🔍', cor: 'pesquisa', perfis: [ADM, VET, ATD], para: '/pesquisa' },
  { nome: 'Cadastros', icone: '📋', cor: 'cadastros', perfis: [ADM, VET, ATD], para: '/cadastros' },
  { nome: 'Financeiro', icone: '💰', cor: 'financeiro', perfis: [ADM, ATD], para: '/financeiro' },
  { nome: 'Venda', icone: '🛒', cor: 'venda', perfis: [ADM, ATD] },
  { nome: 'SuperVet', icone: '💊', cor: 'supervet', perfis: [ADM, VET, ATD], para: '/estoque' },
  { nome: 'Exames', icone: '🔬', cor: 'exames', perfis: [ADM, VET], para: '/exames' },
  { nome: 'Mensagens', icone: '✉️', cor: 'mensagens', perfis: [ADM, VET, ATD] },
];

const MODULOS_LATERAIS: Modulo[] = [
  { nome: 'Configurar', icone: '⚙️', cor: 'configurar', perfis: [ADM] },
  { nome: 'Internação', icone: '🏥', cor: 'internacao', perfis: [ADM, VET], para: '/internacoes' },
  { nome: 'Fila', icone: '🕐', cor: 'fila', perfis: [ADM, VET, ATD] },
];

function saudacao(hora: number) {
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function Inicio() {
  const { usuario, temPerfil, sair } = useAuth();
  const agora = new Date();
  const primeiroNome = usuario?.nome.split(' ')[0];
  const funcionario = temPerfil(ADM, VET, ATD);
  // RN12 e validade: o bloco do estoque mostra quantos alertas há.
  const estoque = useIndicadoresEstoque(funcionario);

  return (
    <AppLayout>
      <main className="flex flex-1 flex-col gap-8 p-6 lg:flex-row lg:p-10">
        <section className="flex-1">
          <h1 className="text-2xl font-bold">
            {saudacao(agora.getHours())}, {primeiroNome}! <span aria-hidden="true">👋</span>
          </h1>
          <p className="mt-1 text-sm text-muted first-letter:uppercase">
            {agora.toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>

          {funcionario ? (
            <>
              <div className="mt-8 grid max-w-xl gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <BuscaRapida categoria="pacientes" placeholder="Buscar Paciente" />
                  <BuscaRapida categoria="responsaveis" placeholder="Buscar Responsável" />
                </div>
                <div className="flex flex-col gap-3">
                  <Atalho para="/cadastros/pacientes/novo" icone="🐾" cor="claro">
                    Novo Paciente
                  </Atalho>
                  <Atalho para="/cadastros/responsaveis/novo" icone="👤" cor="escuro">
                    Novo Responsável
                  </Atalho>
                </div>
              </div>
              <Indicadores />
            </>
          ) : (
            // TODO: área do responsável (tutor) — consultas, histórico e animais próprios.
            <p className="mt-8 max-w-md text-sm text-muted">
              A área do responsável está em construção. Em breve você poderá acompanhar as consultas
              e o histórico dos seus animais por aqui.
            </p>
          )}
        </section>

        {funcionario && (
          <nav aria-label="Módulos do sistema" className="flex gap-3">
            <ul className="grid flex-1 grid-cols-2 content-start gap-3 lg:w-96 lg:flex-none">
              {MODULOS_PRINCIPAIS.filter((m) => temPerfil(...m.perfis)).map((m) => (
                <li key={m.nome}>
                  <BlocoModulo
                    modulo={m}
                    alertas={m.para === '/estoque' ? estoque.data?.totalAlertas : undefined}
                  />
                </li>
              ))}
            </ul>
            <ul className="flex w-24 flex-col gap-3">
              <li>
                <button
                  type="button"
                  onClick={sair}
                  className={blocoVariants({ cor: 'sair', lateral: true, ativo: true })}
                >
                  <span aria-hidden="true" className="text-xl">
                    🚪
                  </span>
                  Sair
                </button>
              </li>
              {MODULOS_LATERAIS.filter((m) => temPerfil(...m.perfis)).map((m) => (
                <li key={m.nome}>
                  <BlocoModulo modulo={m} lateral />
                </li>
              ))}
            </ul>
          </nav>
        )}
      </main>
    </AppLayout>
  );
}

const blocoVariants = tv({
  base: 'flex w-full flex-col justify-between rounded-2xl p-3 text-left text-sm font-medium text-foreground shadow-sm transition',
  variants: {
    cor: coresModulo,
    lateral: { true: 'h-20 items-center justify-center gap-1 text-center text-xs', false: 'h-24' },
    ativo: {
      true: 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md',
      false: 'cursor-not-allowed opacity-55',
    },
  },
});

function BlocoModulo({
  modulo,
  lateral = false,
  alertas,
}: {
  modulo: Modulo;
  lateral?: boolean;
  alertas?: number;
}) {
  const conteudo = (
    <>
      <span className="flex items-start justify-between gap-1">
        <span aria-hidden="true" className="text-xl">
          {modulo.icone}
        </span>
        {!!alertas && (
          <span className="rounded-full bg-danger px-2 py-0.5 text-[0.7rem] font-bold text-on-brand">
            {alertas}
            <span className="sr-only"> {alertas === 1 ? 'alerta' : 'alertas'}</span>
          </span>
        )}
      </span>
      {modulo.nome}
    </>
  );

  if (!modulo.para) {
    return (
      <span
        aria-disabled="true"
        title="Em breve"
        className={blocoVariants({ cor: modulo.cor, lateral, ativo: false })}
      >
        {conteudo}
        <span className="sr-only"> (em breve)</span>
      </span>
    );
  }
  return (
    <Link to={modulo.para} className={blocoVariants({ cor: modulo.cor, lateral, ativo: true })}>
      {conteudo}
    </Link>
  );
}

function BuscaRapida({
  categoria,
  placeholder,
}: {
  categoria: 'pacientes' | 'responsaveis';
  placeholder: string;
}) {
  const navigate = useNavigate();
  const [termo, setTermo] = useState('');
  const id = useId();

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (termo.trim()) navigate({ to: '/pesquisa', search: { q: termo.trim(), categoria } });
  };

  return (
    <search>
      <form onSubmit={enviar}>
        <label htmlFor={id} className="sr-only">
          {placeholder}
        </label>
        <input
          id={id}
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder={`🔍 ${placeholder}`}
          className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm placeholder:text-placeholder focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </form>
    </search>
  );
}

function Atalho({
  para,
  icone,
  cor,
  children,
}: {
  para: '/cadastros/pacientes/novo' | '/cadastros/responsaveis/novo';
  icone: string;
  cor: 'claro' | 'escuro';
  children: ReactNode;
}) {
  return (
    <Link
      to={para}
      className={`flex h-24 items-end justify-between rounded-2xl p-4 font-semibold text-on-brand ${
        cor === 'claro'
          ? 'bg-primary hover:bg-primary-hover'
          : 'bg-primary-dark hover:bg-primary-dark-hover'
      }`}
    >
      {children}
      <span aria-hidden="true" className="text-3xl opacity-80">
        {icone}
      </span>
    </Link>
  );
}

function Indicadores() {
  const { data, isError } = useIndicadores();
  const valor = (n: number | undefined) => (isError ? '!' : (n?.toLocaleString('pt-BR') ?? '…'));

  return (
    <section aria-label="Indicadores" className="mt-10 grid max-w-xl grid-cols-3 gap-3">
      <CartaoIndicador
        rotulo="Consultas hoje"
        valor={valor(data?.consultasHoje)}
        barra="bg-modulo-agenda"
      />
      <CartaoIndicador
        rotulo="Pacientes ativos"
        valor={valor(data?.pacientesAtivos)}
        barra="bg-modulo-cadastros"
      />
      <CartaoIndicador
        rotulo="Internações"
        valor={valor(data?.internacoesAtivas)}
        barra="bg-modulo-internacao"
      />
    </section>
  );
}

function CartaoIndicador({
  rotulo,
  valor,
  barra,
}: {
  rotulo: string;
  valor: string;
  barra: string;
}) {
  return (
    <div className="flex overflow-hidden rounded-xl border border-border bg-surface">
      <span aria-hidden="true" className={`w-1.5 ${barra}`} />
      <div className="p-3">
        <p className="text-2xl font-bold">{valor}</p>
        <p className="text-xs text-muted">{rotulo}</p>
      </div>
    </div>
  );
}
