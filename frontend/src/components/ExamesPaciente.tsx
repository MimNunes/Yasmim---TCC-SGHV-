import { Link } from '@tanstack/react-router';
import { tv } from 'tailwind-variants';
import { useExames } from '../hooks/useExames';
import { type ExameResumo, iconeExame, type SituacaoParametro } from '../models/exame';
import { mensagemDeErro } from '../services/api';
import { formatarDataHora } from '../utils/formatadores';

// Selo do exame como no protótipo: Aguardando, Concluído, Alterado (concluído fora da referência).
const badgeVariants = tv({
  base: 'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
  variants: {
    tom: {
      aguardando: 'bg-warning-soft text-warning',
      concluido: 'bg-primary-soft text-primary-dark',
      alterado: 'bg-danger-soft text-danger',
      cancelado: 'bg-surface-muted text-muted',
    },
  },
});

export function BadgeExame({ exame }: { exame: Pick<ExameResumo, 'status' | 'alterado'> }) {
  if (exame.status === 'Cancelado')
    return <span className={badgeVariants({ tom: 'cancelado' })}>Cancelado</span>;
  if (exame.status === 'Solicitado')
    return <span className={badgeVariants({ tom: 'aguardando' })}>Aguardando</span>;
  return exame.alterado ? (
    <span className={badgeVariants({ tom: 'alterado' })}>Alterado</span>
  ) : (
    <span className={badgeVariants({ tom: 'concluido' })}>Concluído</span>
  );
}

export function BadgeSituacaoParametro({ situacao }: { situacao: SituacaoParametro }) {
  const tom = situacao === 'Normal' ? 'concluido' : situacao === 'Alto' ? 'aguardando' : 'alterado';
  return <span className={badgeVariants({ tom })}>{situacao}</span>;
}

type Props = { animalId?: number; prontuarioId?: number; limite?: number };

// Exames de um paciente ou de um atendimento (RF15), do mais recente ao mais antigo.
export function ExamesPaciente({ animalId, prontuarioId, limite = 10 }: Props) {
  const { data, isLoading, isError, error } = useExames({
    animalId,
    prontuarioId,
    tamanhoPagina: limite,
  });

  if (isLoading) return <p className="text-sm text-muted">Carregando…</p>;
  if (isError) return <p className="text-sm text-danger">{mensagemDeErro(error)}</p>;
  if (!data?.itens.length) return <p className="text-sm text-muted">Nenhum exame solicitado.</p>;

  return (
    <ul aria-label="Exames" className="divide-y divide-divider">
      {data.itens.map((e) => (
        <li key={e.id} className="flex items-center justify-between gap-2 py-3 text-sm">
          <span className="flex items-center gap-2">
            <span aria-hidden="true">{iconeExame(e.tipo, e.categoria)}</span>
            <span>
              <Link
                to="/exames"
                search={{ id: e.id }}
                className="font-medium hover:text-primary-dark hover:underline"
              >
                {e.tipo}
              </Link>
              <span className="block text-xs text-muted">
                {formatarDataHora(e.dataSolicitacao)} · {e.veterinarioNome}
              </span>
            </span>
          </span>
          <BadgeExame exame={e} />
        </li>
      ))}
      {data.total > data.itens.length && (
        <li className="py-3 text-xs text-muted">
          + {data.total - data.itens.length} exames anteriores na tela de exames.
        </li>
      )}
    </ul>
  );
}
