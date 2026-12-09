import { Link } from '@tanstack/react-router';
import { useHistoricoClinico } from '../hooks/useProntuarios';
import { TIPO_CONSULTA_ROTULO } from '../models/consulta';
import { mensagemDeErro } from '../services/api';
import { formatarDataHora } from '../utils/formatadores';

// Histórico clínico do paciente (RF04): prontuários do mais recente ao mais antigo.
export function HistoricoClinico({ animalId, limite }: { animalId: number; limite?: number }) {
  const { data, isLoading, isError, error } = useHistoricoClinico(animalId);

  if (isLoading) return <p className="text-sm text-muted">Carregando…</p>;
  if (isError) return <p className="text-sm text-danger">{mensagemDeErro(error)}</p>;
  if (!data?.length) return <p className="text-sm text-muted">Nenhum atendimento registrado.</p>;

  const itens = limite ? data.slice(0, limite) : data;

  return (
    <ul aria-label="Histórico clínico" className="divide-y divide-divider">
      {itens.map((p) => (
        <li key={p.id} className="py-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to="/prontuarios/$id"
              params={{ id: String(p.id) }}
              className="font-medium hover:text-primary-dark hover:underline"
            >
              {formatarDataHora(p.consultaDataHora)} · {TIPO_CONSULTA_ROTULO[p.tipoConsulta]}
            </Link>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                p.encerrado ? 'bg-surface-muted text-muted' : 'bg-info-soft text-info'
              }`}
            >
              {p.encerrado ? 'Encerrado' : 'Em atendimento'}
            </span>
          </div>
          <p className="mt-0.5 text-muted">
            {p.veterinarioNome}
            {p.quantidadeAditamentos > 0 &&
              ` · ${p.quantidadeAditamentos} ${p.quantidadeAditamentos === 1 ? 'aditamento' : 'aditamentos'}`}
          </p>
          {p.diagnostico && <p className="mt-1 line-clamp-2">Diagnóstico: {p.diagnostico}</p>}
        </li>
      ))}
      {limite && data.length > limite && (
        <li className="py-3 text-xs text-muted">
          + {data.length - limite} atendimentos anteriores no cadastro do paciente.
        </li>
      )}
    </ul>
  );
}
