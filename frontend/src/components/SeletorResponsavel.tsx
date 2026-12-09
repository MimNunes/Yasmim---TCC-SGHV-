import { useState } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { useTutor, useTutores } from '../hooks/useTutores';
import { formatarCpf } from '../utils/formatadores';
import { Button } from './Button';
import { Campo, inputTextVariants } from './InputText';

type Props = {
  value?: number;
  onChange: (tutorId: number | undefined) => void;
  erro?: string;
  // Responsável fixo (ex.: "Novo paciente" a partir do detalhe do responsável).
  bloqueado?: boolean;
};

// RN01: o paciente só é salvo com um responsável ativo selecionado da base.
export function SeletorResponsavel({ value, onChange, erro, bloqueado }: Props) {
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca.trim());
  const selecionado = useTutor(value);
  const resultados = useTutores(
    { busca: buscaAtrasada, tamanhoPagina: 6 },
    buscaAtrasada.length >= 2,
  );

  if (value) {
    return (
      <Campo label="Responsável" obrigatorio erro={erro}>
        {(aria) => (
          <div
            id={aria.id}
            className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted px-3 py-2 text-sm"
          >
            <span>
              {selecionado.data ? (
                <>
                  <strong className="font-semibold">{selecionado.data.nome}</strong>
                  <span className="text-muted"> · CPF {formatarCpf(selecionado.data.cpf)}</span>
                </>
              ) : (
                <span className="text-muted">Carregando…</span>
              )}
            </span>
            {!bloqueado && (
              <Button variant="ghost" size="sm" onClick={() => onChange(undefined)}>
                Trocar
              </Button>
            )}
          </div>
        )}
      </Campo>
    );
  }

  return (
    <Campo label="Responsável" obrigatorio erro={erro}>
      {(aria) => (
        <div className="relative">
          <input
            {...aria}
            type="search"
            autoComplete="off"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Busque pelo nome, CPF ou telefone do responsável"
            className={inputTextVariants({ invalido: !!erro })}
          />
          {buscaAtrasada.length >= 2 && (
            <ul
              aria-label="Responsáveis encontrados"
              className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
            >
              {resultados.isLoading && <li className="px-3 py-2 text-sm text-muted">Buscando…</li>}
              {resultados.data?.itens.length === 0 && (
                <li className="px-3 py-2 text-sm text-muted">
                  Nenhum responsável ativo encontrado.
                </li>
              )}
              {resultados.data?.itens.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(t.id);
                      setBusca('');
                    }}
                    className="w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-surface-muted"
                  >
                    <span className="font-medium">{t.nome}</span>
                    <span className="text-muted"> · CPF {formatarCpf(t.cpf)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Campo>
  );
}
