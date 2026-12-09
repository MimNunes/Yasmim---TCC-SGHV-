import { Link, useNavigate } from '@tanstack/react-router';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { tv } from 'tailwind-variants';
import { Button, buttonVariants } from '../../components/Button';
import { inputTextVariants, TextAreaField } from '../../components/InputText';
import { Carregando, Dialogo, ErroCarregamento, PageHeader } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useCancelarConsulta, useConfirmarConsulta, useConsultas } from '../../hooks/useConsultas';
import { useVeterinarios } from '../../hooks/usePainel';
import { useAbrirProntuario } from '../../hooks/useProntuarios';
import {
  type Consulta,
  emAtendimento,
  podeAlterar,
  podeCancelar,
  STATUS_CONSULTA_ROTULO,
  type StatusConsulta,
  TIPO_CONSULTA_ROTULO,
} from '../../models/consulta';
import { mensagemDeErro } from '../../services/api';
import {
  agoraBrasilia,
  formatarDataExtenso,
  formatarDataHora,
  formatarHora,
  formatarTelefone,
  partesBrasilia,
  somarDias,
} from '../../utils/formatadores';

// Agenda de consultas (RF03). Sem protótipo próprio: segue o padrão visual dos demais módulos.

export type FiltroAgenda = { data: string; veterinarioId?: number; canceladas: boolean };

type Props = FiltroAgenda & { onMudarFiltro: (mudanca: Partial<FiltroAgenda>) => void };

export function Agenda({ data, veterinarioId, canceladas, onMudarFiltro }: Props) {
  const hoje = agoraBrasilia().data;
  const veterinarios = useVeterinarios();
  const idData = useId();
  const idVet = useId();
  const idCanceladas = useId();
  const [cancelando, setCancelando] = useState<Consulta>();

  const {
    data: consultas,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useConsultas({
    inicio: `${data}T00:00:00`,
    fim: `${somarDias(data, 1)}T00:00:00`,
    veterinarioId,
    incluirCanceladas: canceladas,
  });

  const ativas = consultas?.filter((c) => c.status !== 'Cancelada').length ?? 0;

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🗓️"
        titulo="Agenda"
        subtitulo="Consultas agendadas por dia e veterinário"
        acoes={
          <Link
            to="/agenda/nova"
            search={{ data: data >= hoje ? data : undefined, veterinarioId }}
            className={buttonVariants()}
          >
            + Nova consulta
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl bg-surface p-4 shadow-sm">
        <div className="flex items-end gap-1">
          <Button
            variant="outline"
            size="md"
            aria-label="Dia anterior"
            onClick={() => onMudarFiltro({ data: somarDias(data, -1) })}
          >
            ‹
          </Button>
          <div className="flex flex-col gap-1">
            <label htmlFor={idData} className="text-xs font-medium text-muted">
              Dia
            </label>
            <input
              id={idData}
              type="date"
              value={data}
              onChange={(e) => e.target.value && onMudarFiltro({ data: e.target.value })}
              className={inputTextVariants({ className: 'w-44' })}
            />
          </div>
          <Button
            variant="outline"
            size="md"
            aria-label="Próximo dia"
            onClick={() => onMudarFiltro({ data: somarDias(data, 1) })}
          >
            ›
          </Button>
          <Button
            variant="ghost"
            size="md"
            disabled={data === hoje}
            onClick={() => onMudarFiltro({ data: hoje })}
          >
            Hoje
          </Button>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={idVet} className="text-xs font-medium text-muted">
            Veterinário
          </label>
          <select
            id={idVet}
            value={veterinarioId ?? ''}
            onChange={(e) =>
              onMudarFiltro({ veterinarioId: e.target.value ? Number(e.target.value) : undefined })
            }
            className={inputTextVariants({ className: 'w-64' })}
          >
            <option value="">Todos</option>
            {veterinarios.data?.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nome}
              </option>
            ))}
          </select>
        </div>

        <label
          htmlFor={idCanceladas}
          className="flex h-11 cursor-pointer items-center gap-2 text-sm text-muted"
        >
          <input
            id={idCanceladas}
            type="checkbox"
            checked={canceladas}
            onChange={(e) => onMudarFiltro({ canceladas: e.target.checked })}
            className="size-4 accent-primary-dark"
          />
          Mostrar canceladas
        </label>
      </div>

      <h2 className="mb-3 text-sm font-semibold first-letter:uppercase">
        {formatarDataExtenso(data)}
        {data === hoje && ' (hoje)'}
        <span className="font-normal text-muted">
          {' '}
          · {ativas === 1 ? '1 consulta' : `${ativas} consultas`}
        </span>
      </h2>

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}

      {consultas &&
        (consultas.length === 0 ? (
          <p className="rounded-2xl bg-surface p-10 text-center text-sm text-muted">
            Nenhuma consulta neste dia.
          </p>
        ) : (
          <ol
            aria-label="Consultas do dia"
            className={`flex flex-col gap-2 ${isFetching ? 'opacity-70' : ''}`}
          >
            {consultas.map((c) => (
              <CartaoConsulta key={c.id} consulta={c} onCancelar={() => setCancelando(c)} />
            ))}
          </ol>
        ))}

      <Dialogo
        aberto={!!cancelando}
        titulo="Cancelar consulta"
        onFechar={() => setCancelando(undefined)}
      >
        {cancelando && (
          <CancelarForm consulta={cancelando} onConcluir={() => setCancelando(undefined)} />
        )}
      </Dialogo>
    </main>
  );
}

const statusVariants = tv({
  base: 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium',
  variants: {
    status: {
      Agendada: 'bg-info-soft text-info',
      Confirmada: 'bg-primary-soft text-primary-dark',
      Realizada: 'bg-surface-muted text-muted',
      Cancelada: 'bg-danger-soft text-danger',
      Faltou: 'bg-modulo-financeiro text-foreground',
    } satisfies Record<StatusConsulta, string>,
  },
});

export function BadgeStatusConsulta({ status }: { status: StatusConsulta }) {
  return <span className={statusVariants({ status })}>{STATUS_CONSULTA_ROTULO[status]}</span>;
}

function CartaoConsulta({
  consulta: c,
  onCancelar,
}: {
  consulta: Consulta;
  onCancelar: () => void;
}) {
  const confirmar = useConfirmarConsulta();
  const abrirProntuario = useAbrirProntuario();
  const navigate = useNavigate();
  const { temPerfil } = useAuth();
  const cancelada = c.status === 'Cancelada';
  const cancelavel = podeCancelar(c);
  // RF04/RN07: o veterinário inicia o atendimento no dia da consulta (ou depois, se atrasado).
  const podeIniciar =
    temPerfil('Veterinario') &&
    podeAlterar(c) &&
    partesBrasilia(c.dataHora).data <= agoraBrasilia().data;

  const iniciarAtendimento = () =>
    abrirProntuario.mutate(c.id, {
      onSuccess: (p) => navigate({ to: '/prontuarios/$id', params: { id: String(p.id) } }),
      onError: (erro) => toast.error(mensagemDeErro(erro)),
    });

  return (
    <li
      className={`grid gap-3 rounded-2xl border bg-surface p-4 sm:grid-cols-[7rem_1fr_auto] ${
        cancelada ? 'border-danger/20 opacity-75' : 'border-transparent'
      }`}
    >
      <div className={cancelada ? 'line-through' : ''}>
        <p className="text-lg font-bold">{formatarHora(c.dataHora)}</p>
        <p className="text-xs text-muted">
          até {formatarHora(c.fim)} · {c.duracaoMinutos} min
        </p>
      </div>

      <div className="min-w-0 text-sm">
        <p className="flex flex-wrap items-center gap-2">
          <Link
            to="/cadastros/pacientes/$id"
            params={{ id: String(c.animalId) }}
            className="font-semibold hover:text-primary-dark hover:underline"
          >
            {c.animalNome}
          </Link>
          <span className="text-xs text-muted">{c.animalEspecie}</span>
          <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">
            {TIPO_CONSULTA_ROTULO[c.tipo]}
          </span>
          {emAtendimento(c) ? (
            <span className="inline-flex rounded-full bg-info-soft px-2.5 py-0.5 text-xs font-medium text-info">
              Em atendimento
            </span>
          ) : (
            <BadgeStatusConsulta status={c.status} />
          )}
        </p>
        <p className="mt-1 text-muted">
          Responsável: {c.tutorNome} · {formatarTelefone(c.tutorTelefone)}
        </p>
        <p className="text-muted">Veterinário: {c.veterinarioNome}</p>
        {c.motivo && <p className="mt-1">Motivo: {c.motivo}</p>}
        {cancelada && (
          // RN06: quem cancelou, quando e por quê.
          <p className="mt-1 text-danger">
            Cancelada por {c.canceladoPorNome} em{' '}
            {c.dataCancelamento && formatarDataHora(c.dataCancelamento)} — {c.motivoCancelamento}
          </p>
        )}
      </div>

      {(podeAlterar(c) || c.prontuarioId !== null) && (
        <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
          {c.prontuarioId !== null && (
            <Link
              to="/prontuarios/$id"
              params={{ id: String(c.prontuarioId) }}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              🩺 Prontuário
            </Link>
          )}
          {podeIniciar && (
            <Button
              size="sm"
              variant="secondary"
              loading={abrirProntuario.isPending}
              onClick={iniciarAtendimento}
            >
              🩺 Iniciar atendimento
            </Button>
          )}
          {podeAlterar(c) && c.status === 'Agendada' && (
            <Button
              size="sm"
              variant="secondary"
              loading={confirmar.isPending}
              onClick={() =>
                confirmar.mutate(c.id, {
                  onSuccess: () => toast.success('Consulta confirmada.'),
                  onError: (erro) => toast.error(mensagemDeErro(erro)),
                })
              }
            >
              Confirmar
            </Button>
          )}
          {podeAlterar(c) && (
            <Link
              to="/agenda/$id/editar"
              params={{ id: String(c.id) }}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Reagendar
            </Link>
          )}
          {podeAlterar(c) && (
            <Button
              size="sm"
              variant="outline"
              disabled={!cancelavel}
              // RN05: só com 2 h de antecedência. O back-end também recusa.
              title={
                cancelavel
                  ? undefined
                  : 'Cancelamento só é permitido até 2 horas antes da consulta (RN05).'
              }
              onClick={onCancelar}
            >
              Cancelar
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

function CancelarForm({ consulta, onConcluir }: { consulta: Consulta; onConcluir: () => void }) {
  const cancelar = useCancelarConsulta();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string>();

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!motivo.trim()) {
      setErro('Informe o motivo do cancelamento.');
      return;
    }
    cancelar.mutate(
      { id: consulta.id, motivo: motivo.trim() },
      {
        onSuccess: () => {
          toast.success('Consulta cancelada.');
          onConcluir();
        },
        onError: (falha) => toast.error(mensagemDeErro(falha)),
      },
    );
  };

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-4">
      <p className="text-sm text-muted">
        <strong>{consulta.animalNome}</strong> às {formatarHora(consulta.dataHora)} com{' '}
        {consulta.veterinarioNome}. O cancelamento fica registrado com data, hora, motivo e
        responsável (RN06).
      </p>
      <TextAreaField
        label="Motivo do cancelamento"
        obrigatorio
        value={motivo}
        onChange={(e) => {
          setMotivo(e.target.value);
          setErro(undefined);
        }}
        erro={erro}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={cancelar.isPending}>
          Voltar
        </Button>
        <Button type="submit" variant="secondary" loading={cancelar.isPending}>
          Cancelar consulta
        </Button>
      </div>
    </form>
  );
}
