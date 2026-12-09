import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, buttonVariants } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import {
  BadgeSituacao,
  Carregando,
  ConfirmDialog,
  Dado,
  Dialogo,
  ErroCarregamento,
  PageHeader,
  Paginacao,
  Secao,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  useAlterarSituacaoItem,
  useItemEstoque,
  useMovimentacoes,
  useRegistrarEntrada,
  useRegistrarSaida,
} from '../../hooks/useEstoque';
import {
  DIAS_ALERTA_VALIDADE,
  formatarQuantidade,
  type ItemEstoque,
  type LoteEstoque,
  MOTIVO_ROTULO,
  MOTIVOS_ENTRADA,
  MOTIVOS_SAIDA,
  nomeCompleto,
  TIPO_ITEM_ROTULO,
} from '../../models/estoque';
import {
  type EntradaForm,
  entradaSchema,
  entradaVazia,
  formParaEntrada,
  formParaSaida,
  type SaidaForm,
  saidaSchema,
  saidaVazia,
} from '../../schemas/estoque';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { diasAte, formatarData, formatarDataHora, hojeIso } from '../../utils/formatadores';
import { alertaVariants } from './EstoqueLista';

// Detalhe do item (RF07): saldo, alertas (RN12 e validade), lotes, histórico e movimentações.
export function ItemEstoqueDetalhe({ id }: { id: number }) {
  const { data: item, isLoading, isError, error, refetch } = useItemEstoque(id);
  const alterarSituacao = useAlterarSituacaoItem(id);
  const { temPerfil } = useAuth();
  // Cadastro e entradas: administrador e atendente (EstoqueController). Saídas: qualquer funcionário.
  const gestao = temPerfil('Administrador', 'Atendente');
  const [dialogo, setDialogo] = useState<'entrada' | 'saida' | 'inativar' | null>(null);

  if (isLoading) return <Carregando />;
  if (isError || !item)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  const fechar = () => setDialogo(null);
  const alternarSituacao = () =>
    alterarSituacao.mutate(!item.ativo, {
      onSuccess: () => {
        toast.success(item.ativo ? 'Item inativado.' : 'Item reativado.');
        fechar();
      },
      onError: (erro) => toast.error(mensagemDeErro(erro)),
    });

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="💊"
        titulo={nomeCompleto(item)}
        subtitulo={[TIPO_ITEM_ROTULO[item.tipo], item.principioAtivo].filter(Boolean).join(' · ')}
        acoes={
          <>
            {item.ativo && gestao && (
              <Button onClick={() => setDialogo('entrada')}>+ Registrar entrada</Button>
            )}
            {item.ativo && (
              <Button variant="secondary" onClick={() => setDialogo('saida')}>
                − Registrar saída
              </Button>
            )}
            {gestao && (
              <>
                <Link
                  to="/estoque/$id/editar"
                  params={{ id: String(id) }}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  ✏️ Editar
                </Link>
                <Button
                  variant="outline"
                  onClick={() => (item.ativo ? setDialogo('inativar') : alternarSituacao())}
                >
                  {item.ativo ? 'Inativar' : 'Reativar'}
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="flex max-w-5xl flex-col gap-4">
        <AlertasDoItem item={item} />

        <Secao icone="📦" titulo="Saldo" acoes={<BadgeSituacao ativo={item.ativo} />}>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dado rotulo="Disponível (dentro da validade)">
              <span className={`text-lg font-bold ${item.abaixoDoMinimo ? 'text-danger' : ''}`}>
                {formatarQuantidade(item.disponivel, item.unidade)}
              </span>
            </Dado>
            <Dado rotulo="Estoque mínimo">
              {formatarQuantidade(item.estoqueMinimo, item.unidade)}
            </Dado>
            <Dado rotulo="Em lotes vencidos">
              {item.vencido > 0 ? formatarQuantidade(item.vencido, item.unidade) : null}
            </Dado>
            <Dado rotulo="Cadastrado em">{formatarDataHora(item.dataCriacao)}</Dado>
          </dl>
          {item.observacoes && (
            <p className="mt-4 whitespace-pre-line text-sm text-muted">{item.observacoes}</p>
          )}
        </Secao>

        <Lotes item={item} />
        <Movimentacoes id={id} unidade={item.unidade} />
      </div>

      <Dialogo aberto={dialogo === 'entrada'} titulo="Registrar entrada" onFechar={fechar}>
        <EntradaFormulario item={item} onConcluir={fechar} />
      </Dialogo>
      <Dialogo aberto={dialogo === 'saida'} titulo="Registrar saída" onFechar={fechar}>
        <SaidaFormulario item={item} onConcluir={fechar} />
      </Dialogo>
      <ConfirmDialog
        aberto={dialogo === 'inativar'}
        titulo="Inativar item?"
        mensagem={
          <>
            <strong>{nomeCompleto(item)}</strong> deixará de aparecer no estoque e não poderá ser
            movimentado. Lotes e histórico são preservados, e o item pode ser reativado depois.
          </>
        }
        textoConfirmar="Inativar"
        carregando={alterarSituacao.isPending}
        onConfirmar={alternarSituacao}
        onCancelar={fechar}
      />
    </main>
  );
}

function AlertasDoItem({ item }: { item: ItemEstoque }) {
  const vencendo = item.lotes.filter((l) => {
    const dias = diasAte(l.validade);
    return dias >= 0 && dias <= DIAS_ALERTA_VALIDADE;
  });
  const alertas: string[] = [];
  // RN12
  if (item.abaixoDoMinimo)
    alertas.push(
      item.disponivel === 0
        ? 'Sem estoque dentro da validade.'
        : `Estoque abaixo do mínimo: ${formatarQuantidade(item.disponivel, item.unidade)} disponíveis, mínimo de ${formatarQuantidade(item.estoqueMinimo, item.unidade)}.`,
    );
  if (item.vencido > 0)
    alertas.push(
      `${formatarQuantidade(item.vencido, item.unidade)} em lote vencido: registre o descarte por vencimento.`,
    );
  if (vencendo.length)
    alertas.push(
      `${vencendo.length === 1 ? '1 lote vence' : `${vencendo.length} lotes vencem`} nos próximos ${DIAS_ALERTA_VALIDADE} dias.`,
    );
  if (!alertas.length) return null;

  return (
    <div role="alert" className="rounded-2xl bg-danger-soft p-4 text-sm text-danger">
      <p className="font-semibold">⚠️ Atenção</p>
      <ul className="mt-1 list-disc pl-5">
        {alertas.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </div>
  );
}

function SituacaoLote({ lote }: { lote: LoteEstoque }) {
  const dias = diasAte(lote.validade);
  if (dias < 0) return <span className={alertaVariants({ tom: 'perigo' })}>Vencido</span>;
  if (dias <= DIAS_ALERTA_VALIDADE)
    return (
      <span className={alertaVariants({ tom: 'atencao' })}>
        {dias === 0 ? 'Vence hoje' : `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
      </span>
    );
  return <span className={alertaVariants({ tom: 'ok' })}>Válido</span>;
}

function Lotes({ item }: { item: ItemEstoque }) {
  return (
    <Secao icone="🏷️" titulo="Lotes em estoque">
      {item.lotes.length === 0 ? (
        <p className="text-sm text-muted">Nenhum lote com saldo.</p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-label="Lotes" className="w-full text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Lote</th>
                <th className="px-3 py-2 font-medium">Validade</th>
                <th className="px-3 py-2 font-medium">Saldo</th>
                <th className="px-3 py-2 font-medium">Entrada</th>
                <th className="px-3 py-2 font-medium">Situação</th>
              </tr>
            </thead>
            <tbody>
              {item.lotes.map((l) => (
                <tr key={l.id} className="border-t border-divider">
                  <td className="px-3 py-2 font-medium">{l.numero}</td>
                  <td className="px-3 py-2">{formatarData(l.validade)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {formatarQuantidade(l.quantidade, item.unidade)}
                  </td>
                  <td className="px-3 py-2 text-muted">{formatarDataHora(l.dataEntrada)}</td>
                  <td className="px-3 py-2">
                    <SituacaoLote lote={l} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        Nas saídas sem lote escolhido, sai primeiro o lote que vence antes. Lotes vencidos não são
        usados: só saem como descarte.
      </p>
    </Secao>
  );
}

const TAMANHO_PAGINA_MOV = 10;

function Movimentacoes({ id, unidade }: { id: number; unidade: string }) {
  const [pagina, setPagina] = useState(1);
  const { data, isLoading, isError, error } = useMovimentacoes(id, pagina, TAMANHO_PAGINA_MOV);

  return (
    <Secao icone="🔁" titulo="Histórico de movimentações">
      {isLoading && <p className="text-sm text-muted">Carregando…</p>}
      {isError && <p className="text-sm text-danger">{mensagemDeErro(error)}</p>}
      {data && data.itens.length === 0 && (
        <p className="text-sm text-muted">Nenhuma movimentação registrada.</p>
      )}
      {data && data.itens.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table aria-label="Movimentações" className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Data</th>
                  <th className="px-3 py-2 font-medium">Movimento</th>
                  <th className="px-3 py-2 font-medium">Quantidade</th>
                  <th className="px-3 py-2 font-medium">Lote</th>
                  <th className="px-3 py-2 font-medium">Responsável</th>
                </tr>
              </thead>
              <tbody>
                {data.itens.map((m) => (
                  <tr key={m.id} className="border-t border-divider align-top">
                    <td className="px-3 py-2 whitespace-nowrap">{formatarDataHora(m.data)}</td>
                    <td className="px-3 py-2">
                      {MOTIVO_ROTULO[m.motivo]}
                      {m.observacao && (
                        <span className="block text-xs text-muted">{m.observacao}</span>
                      )}
                    </td>
                    <td
                      className={`px-3 py-2 whitespace-nowrap font-semibold ${
                        m.tipo === 'Entrada' ? 'text-primary-dark' : 'text-danger'
                      }`}
                    >
                      {m.tipo === 'Entrada' ? '+' : '−'}
                      {formatarQuantidade(m.quantidade, unidade)}
                    </td>
                    <td className="px-3 py-2">{m.loteNumero}</td>
                    <td className="px-3 py-2">{m.usuarioNome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacao
            pagina={pagina}
            tamanhoPagina={TAMANHO_PAGINA_MOV}
            total={data.total}
            onMudar={setPagina}
          />
        </>
      )}
    </Secao>
  );
}

function EntradaFormulario({ item, onConcluir }: { item: ItemEstoque; onConcluir: () => void }) {
  const registrar = useRegistrarEntrada(item.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EntradaForm>({ resolver: zodResolver(entradaSchema), defaultValues: entradaVazia() });

  const enviar = handleSubmit((f) =>
    registrar.mutate(formParaEntrada(f), {
      onSuccess: (salvo) => {
        toast.success(
          `Entrada registrada. Disponível: ${formatarQuantidade(salvo.disponivel, salvo.unidade)}.`,
        );
        onConcluir();
      },
      onError: (erro) => {
        if (
          !aplicarErrosDoServidor(erro, setError, [
            'lote',
            'validade',
            'quantidade',
            'motivo',
            'observacao',
          ])
        )
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 grid grid-cols-2 gap-3">
      <InputText label="Lote" obrigatorio erro={errors.lote?.message} {...register('lote')} />
      <InputText
        label="Validade"
        obrigatorio
        type="date"
        min={hojeIso()}
        erro={errors.validade?.message}
        {...register('validade')}
      />
      <InputText
        label={`Quantidade (${item.unidade})`}
        obrigatorio
        inputMode="decimal"
        erro={errors.quantidade?.message}
        {...register('quantidade')}
      />
      <SelectField label="Motivo" obrigatorio erro={errors.motivo?.message} {...register('motivo')}>
        {MOTIVOS_ENTRADA.map((m) => (
          <option key={m} value={m}>
            {MOTIVO_ROTULO[m]}
          </option>
        ))}
      </SelectField>
      <TextAreaField
        label="Observação"
        wrapperClassName="col-span-2"
        rows={2}
        placeholder="Ex.: nota fiscal, fornecedor"
        erro={errors.observacao?.message}
        {...register('observacao')}
      />
      <p className="col-span-2 text-xs text-muted">
        Um lote já cadastrado recebe a quantidade se a validade for a mesma.
      </p>
      <div className="col-span-2 flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={registrar.isPending}>
          Voltar
        </Button>
        <Button type="submit" loading={registrar.isPending}>
          Registrar entrada
        </Button>
      </div>
    </form>
  );
}

function SaidaFormulario({ item, onConcluir }: { item: ItemEstoque; onConcluir: () => void }) {
  const registrar = useRegistrarSaida(item.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SaidaForm>({ resolver: zodResolver(saidaSchema), defaultValues: saidaVazia() });

  const enviar = handleSubmit((f) =>
    registrar.mutate(formParaSaida(f), {
      onSuccess: (salvo) => {
        toast.success(
          `Saída registrada. Disponível: ${formatarQuantidade(salvo.disponivel, salvo.unidade)}.`,
        );
        // RN12: o alerta aparece no momento em que o mínimo é atingido.
        if (salvo.abaixoDoMinimo)
          toast.warning(
            `${nomeCompleto(salvo)} atingiu o estoque mínimo. Providencie a reposição.`,
          );
        onConcluir();
      },
      onError: (erro) => {
        if (
          !aplicarErrosDoServidor(erro, setError, ['loteId', 'quantidade', 'motivo', 'observacao'])
        )
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 grid grid-cols-2 gap-3">
      <InputText
        label={`Quantidade (${item.unidade})`}
        obrigatorio
        inputMode="decimal"
        erro={errors.quantidade?.message}
        {...register('quantidade')}
      />
      <SelectField label="Motivo" obrigatorio erro={errors.motivo?.message} {...register('motivo')}>
        {MOTIVOS_SAIDA.map((m) => (
          <option key={m} value={m}>
            {MOTIVO_ROTULO[m]}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Lote"
        wrapperClassName="col-span-2"
        erro={errors.loteId?.message}
        {...register('loteId')}
      >
        <option value="">O que vence primeiro (automático)</option>
        {item.lotes.map((l) => (
          <option key={l.id} value={l.id}>
            {l.numero} · validade {formatarData(l.validade)} · {formatarQuantidade(l.quantidade)}
            {diasAte(l.validade) < 0 ? ' · VENCIDO' : ''}
          </option>
        ))}
      </SelectField>
      <TextAreaField
        label="Observação"
        wrapperClassName="col-span-2"
        rows={2}
        erro={errors.observacao?.message}
        {...register('observacao')}
      />
      <p className="col-span-2 text-xs text-muted">
        Disponível: {formatarQuantidade(item.disponivel, item.unidade)} dentro da validade.
      </p>
      <div className="col-span-2 flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={registrar.isPending}>
          Voltar
        </Button>
        <Button type="submit" variant="secondary" loading={registrar.isPending}>
          Registrar saída
        </Button>
      </div>
    </form>
  );
}
