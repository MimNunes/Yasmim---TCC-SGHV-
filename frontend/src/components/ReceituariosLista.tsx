import { Link } from '@tanstack/react-router';
import { useReceituarios } from '../hooks/useReceituarios';
import { mensagemDeErro } from '../services/api';
import { formatarDataHora } from '../utils/formatadores';

// Receituários de um atendimento ou de um paciente (RF06), do mais recente ao mais antigo.
export function ReceituariosLista({
  prontuarioId,
  animalId,
}: {
  prontuarioId?: number;
  animalId?: number;
}) {
  const { data, isLoading, isError, error } = useReceituarios({ prontuarioId, animalId });

  if (isLoading) return <p className="text-sm text-muted">Carregando…</p>;
  if (isError) return <p className="text-sm text-danger">{mensagemDeErro(error)}</p>;
  if (!data?.length) return <p className="text-sm text-muted">Nenhum receituário emitido.</p>;

  return (
    <ul aria-label="Receituários" className="divide-y divide-divider">
      {data.map((r) => (
        <li key={r.id} className="py-3 text-sm">
          <Link
            to="/receituarios/$id"
            params={{ id: String(r.id) }}
            className="font-medium hover:text-primary-dark hover:underline"
          >
            Receituário nº {r.id} · {formatarDataHora(r.dataEmissao)}
          </Link>
          <p className="text-muted">{r.veterinarioNome}</p>
          <p className="mt-0.5 line-clamp-2">{r.medicamentos.join(' · ')}</p>
        </li>
      ))}
    </ul>
  );
}
