import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { tv } from 'tailwind-variants';
import { BuscaLista } from '../../components/BuscaLista';
import { Button, buttonVariants } from '../../components/Button';
import { InputText } from '../../components/InputText';
import { SeletorResponsavel } from '../../components/SeletorResponsavel';
import { Carregando, Dialogo, ErroCarregamento, PageHeader, Paginacao } from '../../components/ui';
import {
  useCobrancas,
  useCriarCobranca,
  useIndicadoresFinanceiro,
} from '../../hooks/useFinanceiro';
import { type FiltroSituacaoCobranca, formatarMoeda, paraValor } from '../../models/financeiro';
import { type NovaCobrancaForm, novaCobrancaSchema } from '../../schemas/financeiro';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { formatarDataDeInstante } from '../../utils/formatadores';

// Financeiro (RF08) — versão mínima: cobranças do atendimento (RN15) e avulsas, pagamentos parciais
// (RN16), desconto do administrador (RN17) e recibo. Sem protótipo; bloco "Financeiro" da tela inicial.

export type FiltroFinanceiroUrl = {
  busca: string;
  pagina: number;
  situacao?: FiltroSituacaoCobranca;
};
type Props = FiltroFinanceiroUrl & {
  onMudarFiltro: (mudanca: Partial<FiltroFinanceiroUrl>) => void;
};

const TAMANHO_PAGINA = 20;
const FILTROS: { valor?: FiltroSituacaoCobranca; rotulo: string }[] = [
  { valor: 'EmAberto', rotulo: 'Em aberto' },
  { valor: 'Quitadas', rotulo: 'Quitadas' },
  { rotulo: 'Todas' },
];

export function Financeiro({ busca, pagina, situacao, onMudarFiltro }: Props) {
  const [criando, setCriando] = useState(false);
  const { data, isLoading, isError, error, refetch, isFetching } = useCobrancas({
    busca: busca || undefined,
    pagina,
    tamanhoPagina: TAMANHO_PAGINA,
    situacao,
  });

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="💰"
        titulo="Financeiro"
        subtitulo="Cobranças, pagamentos e recibos"
        acoes={
          <>
            <Link to="/financeiro/precos" className={buttonVariants({ variant: 'outline' })}>
              Tabela de preços
            </Link>
            <Button onClick={() => setCriando(true)}>+ Nova cobrança</Button>
          </>
        }
      />

      <Indicadores />

      <BuscaListaSemInativos
        busca={busca}
        onMudar={(b) => onMudarFiltro({ busca: b, pagina: 1 })}
      />
      <fieldset className="mb-4 flex flex-wrap gap-2 text-xs">
        <legend className="sr-only">Filtrar por situação</legend>
        {FILTROS.map((f) => (
          <button
            key={f.rotulo}
            type="button"
            aria-pressed={situacao === f.valor}
            onClick={() => onMudarFiltro({ situacao: f.valor, pagina: 1 })}
            className={filtroVariants({ ativo: situacao === f.valor })}
          >
            {f.rotulo}
          </button>
        ))}
      </fieldset>

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}
      {data && (
        <div className={`rounded-3xl bg-surface p-2 ${isFetching ? 'opacity-70' : ''}`}>
          {data.itens.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Nenhuma cobrança encontrada.</p>
          ) : (
            <div className="overflow-x-auto">
              <table aria-label="Cobranças" className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Data</th>
                    <th className="px-4 py-3 font-medium">Cobrança</th>
                    <th className="px-4 py-3 font-medium">Responsável</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                    <th className="px-4 py-3 text-right font-medium">Saldo</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.itens.map((c) => (
                    <tr key={c.id} className="border-t border-divider hover:bg-surface-muted">
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatarDataDeInstante(c.dataCriacao)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to="/financeiro/cobrancas/$id"
                          params={{ id: String(c.id) }}
                          className="font-medium hover:text-primary-dark hover:underline"
                        >
                          {c.descricao}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{c.tutorNome}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatarMoeda(c.total)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap font-semibold">
                        {formatarMoeda(c.saldo)}
                      </td>
                      <td className="px-4 py-3">
                        <BadgeCobranca quitada={c.quitada} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {data && data.total > 0 && (
        <Paginacao
          pagina={data.pagina}
          tamanhoPagina={data.tamanhoPagina}
          total={data.total}
          onMudar={(p) => onMudarFiltro({ pagina: p })}
        />
      )}

      <Dialogo aberto={criando} titulo="Nova cobrança" onFechar={() => setCriando(false)}>
        <NovaCobranca onConcluir={() => setCriando(false)} />
      </Dialogo>
    </main>
  );
}

// BuscaLista sem a opção "incluir inativos" (cobranças não são inativadas).
function BuscaListaSemInativos({
  busca,
  onMudar,
}: {
  busca: string;
  onMudar: (busca: string) => void;
}) {
  return (
    <div className="[&_label:has(input[type=checkbox])]:hidden">
      <BuscaLista
        busca={busca}
        incluirInativos={false}
        placeholder="Buscar por responsável, paciente ou descrição"
        onMudar={(f) => onMudar(f.busca)}
      />
    </div>
  );
}

export function BadgeCobranca({ quitada }: { quitada: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        quitada ? 'bg-primary-soft text-primary-dark' : 'bg-warning-soft text-warning'
      }`}
    >
      {quitada ? 'Quitada' : 'Em aberto'}
    </span>
  );
}

function Indicadores() {
  const { data, isError } = useIndicadoresFinanceiro();
  const valor = (n?: number, moeda = true) =>
    isError ? '!' : n === undefined ? '…' : moeda ? formatarMoeda(n) : n.toLocaleString('pt-BR');

  return (
    <section
      aria-label="Indicadores financeiros"
      className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      <Cartao rotulo="Cobranças em aberto" valor={valor(data?.cobrancasEmAberto, false)} />
      <Cartao rotulo="Saldo a receber" valor={valor(data?.saldoEmAberto)} />
      <Cartao rotulo="Recebido hoje" valor={valor(data?.recebidoHoje)} />
      <Cartao rotulo="Recebido no mês" valor={valor(data?.recebidoMes)} />
    </section>
  );
}

function Cartao({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-sm">
      <p className="text-xs text-muted">{rotulo}</p>
      <p className="mt-1 text-xl font-bold">{valor}</p>
    </div>
  );
}

// Cobrança avulsa (ex.: venda no balcão), com o primeiro item; outros itens entram no detalhe.
function NovaCobranca({ onConcluir }: { onConcluir: () => void }) {
  const criar = useCriarCobranca();
  const navigate = useNavigate();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NovaCobrancaForm>({
    resolver: zodResolver(novaCobrancaSchema),
    defaultValues: { descricao: '', item: { descricao: '', quantidade: '1', valorUnitario: '' } },
  });

  const enviar = handleSubmit((f) =>
    criar.mutate(
      {
        tutorId: f.tutorId,
        animalId: null,
        descricao: f.descricao.trim(),
        itens: [
          {
            descricao: f.item.descricao.trim(),
            quantidade: paraValor(f.item.quantidade),
            valorUnitario: paraValor(f.item.valorUnitario),
          },
        ],
      },
      {
        onSuccess: (c) => {
          toast.success('Cobrança criada.');
          onConcluir();
          navigate({ to: '/financeiro/cobrancas/$id', params: { id: String(c.id) } });
        },
        onError: (erro) => {
          if (!aplicarErrosDoServidor(erro, setError, ['tutorId', 'descricao']))
            toast.error(mensagemDeErro(erro));
        },
      },
    ),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <Controller
          name="tutorId"
          control={control}
          render={({ field }) => (
            <SeletorResponsavel
              value={field.value}
              onChange={field.onChange}
              erro={errors.tutorId?.message}
            />
          )}
        />
      </div>
      <InputText
        label="Descrição da cobrança"
        obrigatorio
        wrapperClassName="col-span-2"
        placeholder="Ex.: Venda no balcão"
        erro={errors.descricao?.message}
        {...register('descricao')}
      />
      <InputText
        label="Item"
        obrigatorio
        wrapperClassName="col-span-2"
        erro={errors.item?.descricao?.message}
        {...register('item.descricao')}
      />
      <InputText
        label="Quantidade"
        obrigatorio
        inputMode="decimal"
        erro={errors.item?.quantidade?.message}
        {...register('item.quantidade')}
      />
      <InputText
        label="Valor unitário (R$)"
        obrigatorio
        inputMode="decimal"
        erro={errors.item?.valorUnitario?.message}
        {...register('item.valorUnitario')}
      />
      <div className="col-span-2 flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={criar.isPending}>
          Voltar
        </Button>
        <Button type="submit" loading={criar.isPending}>
          Criar cobrança
        </Button>
      </div>
    </form>
  );
}

const filtroVariants = tv({
  base: 'cursor-pointer rounded-full border px-3 py-1',
  variants: {
    ativo: {
      true: 'border-primary bg-primary font-semibold text-on-brand',
      false: 'border-border bg-surface text-muted hover:bg-surface-muted',
    },
  },
});
