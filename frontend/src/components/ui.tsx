import { type ReactNode, useEffect, useRef } from 'react';
import { tv } from 'tailwind-variants';
import { Button } from './Button';

// Primitivos visuais pequenos e reutilizados nas telas de cadastro.

export function PageHeader({
  icone,
  titulo,
  subtitulo,
  acoes,
}: {
  icone?: string;
  titulo: string;
  subtitulo?: string;
  acoes?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold">
          {icone && <span aria-hidden="true">{icone}</span>}
          {titulo}
        </h1>
        {subtitulo && <p className="mt-1 text-sm text-muted">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </header>
  );
}

export function Secao({
  icone,
  titulo,
  children,
  acoes,
}: {
  icone?: string;
  titulo: string;
  children: ReactNode;
  acoes?: ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-surface p-6 shadow-[0_4px_20px_rgb(56_74_69/0.05)]">
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {icone && <span aria-hidden="true">{icone}</span>}
          {titulo}
        </h2>
        {acoes}
      </div>
      {children}
    </section>
  );
}

const badgeVariants = tv({
  base: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
  variants: {
    tom: {
      sucesso: 'bg-primary-soft text-primary-dark',
      neutro: 'bg-surface-muted text-muted',
    },
  },
});

export function BadgeSituacao({ ativo }: { ativo: boolean }) {
  return (
    <span className={badgeVariants({ tom: ativo ? 'sucesso' : 'neutro' })}>
      {ativo ? 'Ativo' : 'Inativo'}
    </span>
  );
}

// Par rótulo/valor para telas de detalhe.
export function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{rotulo}</dt>
      <dd className="mt-0.5 text-sm">{children || <span className="text-placeholder">—</span>}</dd>
    </div>
  );
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <p role="status" className="py-10 text-center text-sm text-muted">
      {texto}
    </p>
  );
}

export function ErroCarregamento({
  mensagem,
  onTentarNovamente,
}: {
  mensagem: string;
  onTentarNovamente?: () => void;
}) {
  return (
    <div role="alert" className="rounded-2xl bg-danger-soft p-6 text-center text-sm text-danger">
      <p>{mensagem}</p>
      {onTentarNovamente && (
        <Button variant="outline" size="sm" className="mt-3" onClick={onTentarNovamente}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}

export function Paginacao({
  pagina,
  tamanhoPagina,
  total,
  onMudar,
}: {
  pagina: number;
  tamanhoPagina: number;
  total: number;
  onMudar: (pagina: number) => void;
}) {
  const totalPaginas = Math.max(1, Math.ceil(total / tamanhoPagina));
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanhoPagina + 1;
  const fim = Math.min(pagina * tamanhoPagina, total);

  return (
    <nav
      aria-label="Paginação"
      className="mt-4 flex items-center justify-between text-sm text-muted"
    >
      <span>
        {inicio}–{fim} de {total}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pagina <= 1}
          onClick={() => onMudar(pagina - 1)}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={pagina >= totalPaginas}
          onClick={() => onMudar(pagina + 1)}
        >
          Próxima
        </Button>
      </div>
    </nav>
  );
}

// Diálogo modal nativo (<dialog>): foco preso e tecla Esc já tratados pelo navegador.
export function Dialogo({
  aberto,
  titulo,
  onFechar,
  children,
}: {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      className="m-auto w-full max-w-sm rounded-3xl bg-surface p-6 text-foreground shadow-xl backdrop:bg-foreground/30"
    >
      <h2 className="text-base font-bold">{titulo}</h2>
      {/* Só monta o conteúdo aberto: formulários internos começam limpos a cada abertura. */}
      {aberto && children}
    </dialog>
  );
}

export function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  textoConfirmar,
  carregando,
  onConfirmar,
  onCancelar,
}: {
  aberto: boolean;
  titulo: string;
  mensagem: ReactNode;
  textoConfirmar: string;
  carregando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  return (
    <Dialogo aberto={aberto} titulo={titulo} onFechar={onCancelar}>
      <div className="mt-2 text-sm text-muted">{mensagem}</div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancelar} disabled={carregando}>
          Cancelar
        </Button>
        <Button variant="secondary" onClick={onConfirmar} loading={carregando}>
          {textoConfirmar}
        </Button>
      </div>
    </Dialogo>
  );
}
