import { Link } from '@tanstack/react-router';
import { Button } from '../../components/Button';
import { Logo } from '../../components/Logo';
import { Carregando, ErroCarregamento } from '../../components/ui';
import { useCobranca } from '../../hooks/useFinanceiro';
import { FORMA_PAGAMENTO_ROTULO, formatarMoeda } from '../../models/financeiro';
import { mensagemDeErro } from '../../services/api';
import { formatarCpf, formatarDataDeInstante, formatarDataHora } from '../../utils/formatadores';

// Recibo da cobrança (RF08: "emitir recibos"), com os itens, o desconto, os pagamentos e o saldo.
export function Recibo({ id }: { id: number }) {
  const { data: c, isLoading, isError, error, refetch } = useCobranca(id);
  if (isLoading) return <Carregando />;
  if (isError || !c)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  return (
    <main className="flex-1 p-4 md:p-6 print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl justify-between gap-2 print:hidden">
        <Link
          to="/financeiro/cobrancas/$id"
          params={{ id: String(c.id) }}
          className="text-sm font-medium text-primary-dark hover:underline"
        >
          ← Voltar à cobrança
        </Link>
        <Button onClick={() => window.print()}>🖨️ Imprimir</Button>
      </div>

      <article
        aria-label="Recibo"
        className="mx-auto max-w-3xl rounded-3xl bg-surface p-8 text-sm shadow-sm print:max-w-none print:rounded-none print:shadow-none"
      >
        <header className="flex items-center justify-between border-b border-divider pb-4">
          <span className="rounded-lg bg-primary-dark px-3 py-1.5 text-on-brand">
            <Logo />
          </span>
          <div className="text-right">
            <h1 className="text-lg font-bold">Recibo</h1>
            <p className="text-xs text-muted">
              Cobrança nº {c.id} · {formatarDataDeInstante(c.dataCriacao)}
            </p>
          </div>
        </header>

        <p className="py-4">
          Recebemos de <strong>{c.tutorNome}</strong> (CPF {formatarCpf(c.tutorCpf)}) a quantia de{' '}
          <strong>{formatarMoeda(c.pago)}</strong>, referente a: {c.descricao}
          {c.animalNome && ` — paciente ${c.animalNome}`}.
        </p>

        <table aria-label="Itens" className="w-full text-left">
          <thead className="text-xs text-muted">
            <tr className="border-b border-divider">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qtd.</th>
              <th className="py-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {c.itens.map((i) => (
              <tr key={i.id} className="border-b border-divider">
                <td className="py-2">{i.descricao}</td>
                <td className="py-2 text-right">{i.quantidade.toLocaleString('pt-BR')}</td>
                <td className="py-2 text-right">{formatarMoeda(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-3 grid max-w-xs gap-1">
          {c.desconto > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted">Desconto</dt>
              <dd>− {formatarMoeda(c.desconto)}</dd>
            </div>
          )}
          <div className="flex justify-between font-semibold">
            <dt>Total</dt>
            <dd>{formatarMoeda(c.total)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Pago</dt>
            <dd>{formatarMoeda(c.pago)}</dd>
          </div>
          <div className="flex justify-between font-semibold">
            <dt>Saldo devedor</dt>
            <dd>{formatarMoeda(c.saldo)}</dd>
          </div>
        </dl>

        {c.pagamentos.length > 0 && (
          <section className="mt-4 border-t border-divider pt-3">
            <h2 className="mb-1 text-xs font-semibold text-muted uppercase">
              Pagamentos recebidos
            </h2>
            <ul>
              {c.pagamentos.map((p) => (
                <li key={p.id}>
                  {formatarDataHora(p.data)} · {FORMA_PAGAMENTO_ROTULO[p.forma]} ·{' '}
                  {formatarMoeda(p.valor)}
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-12 flex flex-col items-center">
          <span className="w-72 border-t border-foreground" aria-hidden="true" />
          <p className="mt-1 text-muted">Assinatura e carimbo</p>
        </footer>
      </article>
    </main>
  );
}
