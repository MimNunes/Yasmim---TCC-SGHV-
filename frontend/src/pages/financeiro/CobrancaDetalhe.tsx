import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, buttonVariants } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import {
  Carregando,
  Dado,
  Dialogo,
  ErroCarregamento,
  PageHeader,
  Secao,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  useAdicionarItem,
  useCobranca,
  useConcederDesconto,
  useRegistrarPagamento,
} from '../../hooks/useFinanceiro';
import {
  type Cobranca,
  FORMA_PAGAMENTO_ROTULO,
  FORMAS_PAGAMENTO,
  formatarMoeda,
  paraValor,
} from '../../models/financeiro';
import {
  type DescontoForm,
  descontoSchema,
  type ItemCobrancaForm,
  itemCobrancaSchema,
  itemCobrancaVazio,
  type PagamentoForm,
  pagamentoSchema,
} from '../../schemas/financeiro';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { formatarDataDeInstante, formatarDataHora } from '../../utils/formatadores';
import { BadgeCobranca } from './Financeiro';

// Cobrança (RF08): itens, desconto (RN17), pagamentos parciais com saldo (RN16) e recibo.
export function CobrancaDetalhe({ id }: { id: number }) {
  const { data: c, isLoading, isError, error, refetch } = useCobranca(id);
  const { temPerfil } = useAuth();
  const [dandoDesconto, setDandoDesconto] = useState(false);

  if (isLoading) return <Carregando />;
  if (isError || !c)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="💰"
        titulo={c.descricao}
        subtitulo={`Cobrança nº ${c.id} · ${formatarDataDeInstante(c.dataCriacao)}`}
        acoes={
          <>
            <Link
              to="/financeiro"
              className="self-center text-sm font-medium text-primary-dark hover:underline"
            >
              ← Financeiro
            </Link>
            <Link
              to="/financeiro/cobrancas/$id/recibo"
              params={{ id: String(c.id) }}
              className={buttonVariants({ variant: 'outline' })}
            >
              🧾 Recibo
            </Link>
            {/* RN17: só o administrador vê a ação (a API também recusa os demais). */}
            {temPerfil('Administrador') && !c.quitada && (
              <Button variant="outline" onClick={() => setDandoDesconto(true)}>
                Conceder desconto
              </Button>
            )}
          </>
        }
      />

      <div className="grid max-w-5xl gap-4 lg:grid-cols-[1fr_18rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Itens cobranca={c} />
          <Pagamentos cobranca={c} />
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <Secao icone="📊" titulo="Resumo" acoes={<BadgeCobranca quitada={c.quitada} />}>
            <dl aria-label="Resumo da cobrança" className="grid gap-2 text-sm">
              <Linha rotulo="Itens" valor={formatarMoeda(c.bruto)} />
              <Linha rotulo="Desconto" valor={`− ${formatarMoeda(c.desconto)}`} />
              <Linha rotulo="Total" valor={formatarMoeda(c.total)} forte />
              <Linha rotulo="Pago" valor={formatarMoeda(c.pago)} />
              <Linha rotulo="Saldo devedor" valor={formatarMoeda(c.saldo)} forte />
            </dl>
            {c.desconto > 0 && (
              <p className="mt-3 text-xs text-muted">
                Desconto concedido por {c.descontoConcedidoPorNome}: {c.motivoDesconto}
              </p>
            )}
          </Secao>
          <Secao icone="👤" titulo="Responsável">
            <dl className="grid gap-3">
              <Dado rotulo="Nome">
                <Link
                  to="/cadastros/responsaveis/$id"
                  params={{ id: String(c.tutorId) }}
                  className="font-medium hover:text-primary-dark hover:underline"
                >
                  {c.tutorNome}
                </Link>
              </Dado>
              {c.animalNome && <Dado rotulo="Paciente">{c.animalNome}</Dado>}
              {c.prontuarioId && (
                <Dado rotulo="Atendimento">
                  <Link
                    to="/prontuarios/$id"
                    params={{ id: String(c.prontuarioId) }}
                    className="text-primary-dark hover:underline"
                  >
                    Ver prontuário
                  </Link>
                </Dado>
              )}
            </dl>
          </Secao>
        </aside>
      </div>

      <Dialogo
        aberto={dandoDesconto}
        titulo="Conceder desconto"
        onFechar={() => setDandoDesconto(false)}
      >
        <DescontoFormulario cobranca={c} onConcluir={() => setDandoDesconto(false)} />
      </Dialogo>
    </main>
  );
}

function Linha({
  rotulo,
  valor,
  forte = false,
}: {
  rotulo: string;
  valor: string;
  forte?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-2 ${forte ? 'font-semibold' : ''}`}>
      <dt className={forte ? '' : 'text-muted'}>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

function Itens({ cobranca: c }: { cobranca: Cobranca }) {
  const [versao, setVersao] = useState(0);
  return (
    <Secao icone="🧾" titulo="Itens">
      <div className="overflow-x-auto">
        <table aria-label="Itens da cobrança" className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Descrição</th>
              <th className="px-3 py-2 text-right font-medium">Qtd.</th>
              <th className="px-3 py-2 text-right font-medium">Valor unit.</th>
              <th className="px-3 py-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {c.itens.map((i) => (
              <tr key={i.id} className="border-t border-divider">
                <td className="px-3 py-2">{i.descricao}</td>
                <td className="px-3 py-2 text-right">{i.quantidade.toLocaleString('pt-BR')}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {formatarMoeda(i.valorUnitario)}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {formatarMoeda(i.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Remontado a cada item incluído: volta limpo (com o React Compiler, reset() não limpava o campo). */}
      <NovoItem key={versao} id={c.id} onIncluido={() => setVersao((v) => v + 1)} />
    </Secao>
  );
}

function NovoItem({ id, onIncluido }: { id: number; onIncluido: () => void }) {
  const adicionar = useAdicionarItem(id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ItemCobrancaForm>({
    resolver: zodResolver(itemCobrancaSchema),
    defaultValues: itemCobrancaVazio(),
  });

  const enviar = handleSubmit((f) =>
    adicionar.mutate(
      {
        descricao: f.descricao.trim(),
        quantidade: paraValor(f.quantidade),
        valorUnitario: paraValor(f.valorUnitario),
      },
      {
        onSuccess: () => {
          toast.success('Item incluído.');
          onIncluido();
        },
        onError: (erro) => {
          if (!aplicarErrosDoServidor(erro, setError, ['descricao', 'quantidade', 'valorUnitario']))
            toast.error(mensagemDeErro(erro));
        },
      },
    ),
  );

  return (
    <form
      noValidate
      onSubmit={enviar}
      aria-label="Incluir item"
      className="mt-4 grid gap-2 border-t border-divider pt-4 sm:grid-cols-[1fr_6rem_8rem_auto] sm:items-start"
    >
      <InputText
        label="Novo item"
        placeholder="Ex.: Hemograma completo"
        erro={errors.descricao?.message}
        {...register('descricao')}
      />
      <InputText
        label="Qtd."
        inputMode="decimal"
        erro={errors.quantidade?.message}
        {...register('quantidade')}
      />
      <InputText
        label="Valor (R$)"
        inputMode="decimal"
        erro={errors.valorUnitario?.message}
        {...register('valorUnitario')}
      />
      <Button type="submit" variant="outline" className="sm:mt-5" loading={adicionar.isPending}>
        Incluir
      </Button>
    </form>
  );
}

// RN16: pagamentos parciais, cada um com a data; o valor sugerido é o saldo.
function Pagamentos({ cobranca: c }: { cobranca: Cobranca }) {
  const [versao, setVersao] = useState(0);
  return (
    <Secao icone="💳" titulo="Pagamentos">
      {c.pagamentos.length === 0 ? (
        <p className="text-sm text-muted">Nenhum pagamento registrado.</p>
      ) : (
        <ul aria-label="Pagamentos" className="divide-y divide-divider">
          {c.pagamentos.map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span>
                {formatarDataHora(p.data)} · {FORMA_PAGAMENTO_ROTULO[p.forma]}
                <span className="text-muted"> · {p.registradoPorNome}</span>
              </span>
              <strong>{formatarMoeda(p.valor)}</strong>
            </li>
          ))}
        </ul>
      )}
      {!c.quitada && (
        <PagamentoFormulario
          // Recria quando o saldo muda (desconto, item novo): o valor sugerido acompanha o saldo.
          key={`${versao}-${c.saldo}`}
          cobranca={c}
          onRegistrado={() => setVersao((v) => v + 1)}
        />
      )}
    </Secao>
  );
}

function PagamentoFormulario({
  cobranca: c,
  onRegistrado,
}: {
  cobranca: Cobranca;
  onRegistrado: () => void;
}) {
  const registrar = useRegistrarPagamento(c.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PagamentoForm>({
    resolver: zodResolver(pagamentoSchema),
    defaultValues: { valor: c.saldo.toFixed(2).replace('.', ','), forma: 'Pix' },
  });

  const enviar = handleSubmit((f) => {
    const valor = paraValor(f.valor);
    if (valor > c.saldo) {
      setError('valor', {
        type: 'rn16',
        message: `O valor é maior que o saldo devedor (${formatarMoeda(c.saldo)}).`,
      });
      return;
    }
    registrar.mutate(
      { valor, forma: f.forma },
      {
        onSuccess: (salvo) => {
          toast.success(
            salvo.quitada
              ? 'Pagamento registrado. Cobrança quitada.'
              : `Pagamento registrado. Saldo: ${formatarMoeda(salvo.saldo)}.`,
          );
          onRegistrado();
        },
        onError: (erro) => {
          if (!aplicarErrosDoServidor(erro, setError, ['valor', 'forma']))
            toast.error(mensagemDeErro(erro));
        },
      },
    );
  });

  return (
    <form
      noValidate
      onSubmit={enviar}
      aria-label="Registrar pagamento"
      className="mt-4 grid gap-2 border-t border-divider pt-4 sm:grid-cols-[10rem_12rem_auto] sm:items-start"
    >
      <InputText
        label="Valor (R$)"
        obrigatorio
        inputMode="decimal"
        erro={errors.valor?.message}
        {...register('valor')}
      />
      <SelectField label="Forma de pagamento" obrigatorio {...register('forma')}>
        {FORMAS_PAGAMENTO.map((f) => (
          <option key={f} value={f}>
            {FORMA_PAGAMENTO_ROTULO[f]}
          </option>
        ))}
      </SelectField>
      <Button type="submit" className="sm:mt-5" loading={registrar.isPending}>
        Registrar pagamento
      </Button>
    </form>
  );
}

function DescontoFormulario({
  cobranca: c,
  onConcluir,
}: {
  cobranca: Cobranca;
  onConcluir: () => void;
}) {
  const conceder = useConcederDesconto(c.id);
  const limite = c.bruto - c.pago;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DescontoForm>({
    resolver: zodResolver(descontoSchema),
    defaultValues: { valor: '', motivo: '' },
  });

  const enviar = handleSubmit((f) =>
    conceder.mutate(
      { valor: paraValor(f.valor), motivo: f.motivo.trim() },
      {
        onSuccess: (salvo) => {
          toast.success(`Desconto aplicado. Saldo: ${formatarMoeda(salvo.saldo)}.`);
          onConcluir();
        },
        onError: (erro) => {
          if (!aplicarErrosDoServidor(erro, setError, ['valor', 'motivo']))
            toast.error(mensagemDeErro(erro));
        },
      },
    ),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-3">
      <p className="text-sm text-muted">
        O desconto substitui o anterior e fica registrado com o seu nome (RN17). Máximo:{' '}
        {formatarMoeda(limite)}.
      </p>
      <InputText
        label="Valor do desconto (R$)"
        obrigatorio
        inputMode="decimal"
        erro={errors.valor?.message}
        {...register('valor')}
      />
      <TextAreaField
        label="Motivo"
        obrigatorio
        rows={2}
        erro={errors.motivo?.message}
        {...register('motivo')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={conceder.isPending}>
          Voltar
        </Button>
        <Button type="submit" loading={conceder.isPending}>
          Aplicar desconto
        </Button>
      </div>
    </form>
  );
}
