import { Link } from '@tanstack/react-router';
import { Button } from '../../components/Button';
import { Logo } from '../../components/Logo';
import { Carregando, ErroCarregamento } from '../../components/ui';
import { useReceituario } from '../../hooks/useReceituarios';
import { SEXO_ROTULO } from '../../models/animal';
import { formatarQuantidade } from '../../models/estoque';
import { mensagemDeErro } from '../../services/api';
import { formatarDataDeInstante, formatarPeso, idade } from '../../utils/formatadores';

// Receituário veterinário digital (RF06): dados do animal, do responsável, medicamentos e posologia,
// com a identificação do veterinário (nome e CRMV) para assinatura. Pronto para imprimir.
export function ReceitaImpressa({ id }: { id: number }) {
  const { data: r, isLoading, isError, error, refetch } = useReceituario(id);
  if (isLoading) return <Carregando />;
  if (isError || !r)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  const endereco = [
    [r.tutorLogradouro, r.tutorNumero].filter(Boolean).join(', '),
    r.tutorBairro,
    [r.tutorCidade, r.tutorUf].filter(Boolean).join('/'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <main className="flex-1 p-4 md:p-6 print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl flex-wrap justify-between gap-2 print:hidden">
        <Link
          to="/prontuarios/$id"
          params={{ id: String(r.prontuarioId) }}
          className="text-sm font-medium text-primary-dark hover:underline"
        >
          ← Voltar ao prontuário
        </Link>
        <Button onClick={() => window.print()}>🖨️ Imprimir</Button>
      </div>

      <article
        aria-label="Receituário"
        className="mx-auto max-w-3xl rounded-3xl bg-surface p-8 shadow-sm print:max-w-none print:rounded-none print:shadow-none"
      >
        <header className="flex items-center justify-between border-b border-divider pb-4">
          <span className="rounded-lg bg-primary-dark px-3 py-1.5 text-on-brand">
            <Logo />
          </span>
          <div className="text-right">
            <h1 className="text-lg font-bold">Receituário veterinário</h1>
            <p className="text-xs text-muted">
              Nº {r.id} · emitido em {formatarDataDeInstante(r.dataEmissao)}
            </p>
          </div>
        </header>

        <section className="grid gap-4 border-b border-divider py-4 text-sm sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold text-muted uppercase">Paciente</h2>
            <p className="font-semibold">{r.animalNome}</p>
            <p>
              {[r.animalEspecie, r.animalRaca, SEXO_ROTULO[r.animalSexo]]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p>
              {idade(r.animalDataNascimento)}
              {r.animalPeso != null && ` · ${formatarPeso(r.animalPeso)}`}
            </p>
            {r.animalAlergias && (
              <p className="mt-1 font-medium text-danger">Alergias: {r.animalAlergias}</p>
            )}
          </div>
          <div>
            <h2 className="text-xs font-semibold text-muted uppercase">Responsável</h2>
            <p className="font-semibold">{r.tutorNome}</p>
            {endereco && <p>{endereco}</p>}
          </div>
        </section>

        <section className="py-4">
          <h2 className="mb-3 text-xs font-semibold text-muted uppercase">Prescrição</h2>
          <ol aria-label="Medicamentos prescritos" className="flex flex-col gap-4">
            {r.itens.map((i, n) => (
              <li key={i.id} className="text-sm">
                <p className="font-semibold">
                  {n + 1}. {i.medicamento}
                  {i.quantidadeDispensada != null && (
                    <span className="font-normal text-muted">
                      {' '}
                      — {formatarQuantidade(i.quantidadeDispensada, i.unidade ?? undefined)}{' '}
                      dispensados pela clínica
                    </span>
                  )}
                </p>
                <p className="mt-0.5 whitespace-pre-line pl-4">{i.posologia}</p>
              </li>
            ))}
          </ol>
        </section>

        {r.orientacoes && (
          <section className="border-t border-divider py-4 text-sm">
            <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Orientações</h2>
            <p className="whitespace-pre-line">{r.orientacoes}</p>
          </section>
        )}

        <footer className="mt-10 flex flex-col items-center text-sm">
          <span className="w-72 border-t border-foreground" aria-hidden="true" />
          <p className="mt-1 font-semibold">{r.veterinarioNome}</p>
          <p className="text-muted">
            Médico(a)-veterinário(a){r.veterinarioCrmv && ` · ${r.veterinarioCrmv}`}
          </p>
        </footer>
      </article>
    </main>
  );
}
