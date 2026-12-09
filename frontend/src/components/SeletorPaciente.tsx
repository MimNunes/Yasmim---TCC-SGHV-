import { useState } from 'react';
import { useAnimais, useAnimal } from '../hooks/useAnimais';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from './Button';
import { Campo, inputTextVariants } from './InputText';

type Props = {
  value?: number;
  onChange: (animalId: number | undefined) => void;
  erro?: string;
  // Paciente fixo (ex.: "Agendar consulta" a partir do cadastro ou da pesquisa).
  bloqueado?: boolean;
};

// Busca pacientes ativos por nome, espécie, raça, microchip, nome ou CPF do responsável.
export function SeletorPaciente({ value, onChange, erro, bloqueado }: Props) {
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca.trim());
  const selecionado = useAnimal(value ?? 0, !!value);
  const resultados = useAnimais(
    { busca: buscaAtrasada, tamanhoPagina: 6 },
    buscaAtrasada.length >= 2,
  );

  if (value) {
    return (
      <Campo label="Paciente" obrigatorio erro={erro}>
        {(aria) => (
          <div
            id={aria.id}
            className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted px-3 py-2 text-sm"
          >
            <span>
              {selecionado.data ? (
                <>
                  <strong className="font-semibold">{selecionado.data.nome}</strong>
                  <span className="text-muted">
                    {' '}
                    · {selecionado.data.especie} · Responsável: {selecionado.data.tutorNome}
                  </span>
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
    <Campo label="Paciente" obrigatorio erro={erro}>
      {(aria) => (
        <div className="relative">
          <input
            {...aria}
            type="search"
            autoComplete="off"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Busque pelo nome do paciente, do responsável ou CPF"
            className={inputTextVariants({ invalido: !!erro })}
          />
          {buscaAtrasada.length >= 2 && (
            <ul
              aria-label="Pacientes encontrados"
              className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
            >
              {resultados.isLoading && <li className="px-3 py-2 text-sm text-muted">Buscando…</li>}
              {resultados.data?.itens.length === 0 && (
                <li className="px-3 py-2 text-sm text-muted">Nenhum paciente ativo encontrado.</li>
              )}
              {resultados.data?.itens.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(a.id);
                      setBusca('');
                    }}
                    className="w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-surface-muted"
                  >
                    <span className="font-medium">{a.nome}</span>
                    <span className="text-muted">
                      {' '}
                      · {a.especie} · Responsável: {a.tutorNome}
                    </span>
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
