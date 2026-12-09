import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { type ChangeEvent, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { BadgeExame, BadgeSituacaoParametro } from '../../components/ExamesPaciente';
import { inputTextVariants, TextAreaField } from '../../components/InputText';
import { Carregando, Dialogo, ErroCarregamento } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  useAnexarArquivo,
  useCancelarExame,
  useExame,
  useInterpretarExame,
  useRegistrarResultado,
  useRemoverArquivo,
} from '../../hooks/useExames';
import {
  type Exame,
  iconeExame,
  PARAMETROS_SUGERIDOS,
  PRIORIDADE_ROTULO,
  SITUACAO_ROTULO,
  type SituacaoParametro,
  TAMANHO_MAXIMO_ARQUIVO,
  TIPOS_ARQUIVO_ACEITOS,
} from '../../models/exame';
import {
  cancelamentoExameSchema,
  formParaResultado,
  interpretacaoSchema,
  parametroVazio,
  type ResultadoForm,
  resultadoParaForm,
  resultadoSchema,
} from '../../schemas/exame';
import { mensagemDeErro } from '../../services/api';
import { examesService } from '../../services/exames';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { formatarDataDeInstante, formatarDataHora, idade } from '../../utils/formatadores';

// Painel de detalhe do protótipo de exames: dados da solicitação, resultados, arquivos e interpretação.
export function DetalheExame({ id }: { id: number }) {
  const { data: e, isLoading, isError, error, refetch } = useExame(id);
  const { temPerfil } = useAuth();
  const veterinario = temPerfil('Veterinario');
  const [editandoResultado, setEditandoResultado] = useState(false);
  const [cancelando, setCancelando] = useState(false);

  if (isLoading) return <Carregando />;
  if (isError || !e)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  const cancelado = e.status === 'Cancelado';
  const aguardando = e.status === 'Solicitado';

  return (
    <article className="overflow-hidden rounded-2xl bg-surface shadow-sm print:shadow-none">
      <header className="flex items-center gap-3 bg-info-soft p-4">
        <span aria-hidden="true" className="text-2xl">
          {iconeExame(e.tipo, e.categoria)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold">{e.tipo}</h2>
          <p className="text-xs text-muted">
            {e.animalNome} ({e.animalRaca ?? e.animalEspecie}) · {e.veterinarioNome} ·{' '}
            {formatarDataDeInstante(e.dataSolicitacao)}
          </p>
        </div>
        <BadgeExame exame={e} />
      </header>

      <dl className="divide-y divide-divider px-4 text-sm">
        <Linha rotulo="Paciente">
          <Link
            to="/cadastros/pacientes/$id"
            params={{ id: String(e.animalId) }}
            className="hover:text-primary-dark hover:underline"
          >
            {e.animalNome}
          </Link>{' '}
          · {e.animalRaca ?? e.animalEspecie} · {idade(e.animalDataNascimento)}
        </Linha>
        <Linha rotulo="Responsável">
          <Link
            to="/cadastros/responsaveis/$id"
            params={{ id: String(e.tutorId) }}
            className="hover:text-primary-dark hover:underline"
          >
            {e.tutorNome}
          </Link>
        </Linha>
        <Linha rotulo="Veterinário solicitante">
          {e.veterinarioNome}
          {e.veterinarioCrmv && ` (${e.veterinarioCrmv})`}
        </Linha>
        <Linha rotulo="Data da solicitação">{formatarDataHora(e.dataSolicitacao)}</Linha>
        <Linha rotulo="Prioridade">{PRIORIDADE_ROTULO[e.prioridade]}</Linha>
        {aguardando && e.previsaoResultado && (
          <Linha rotulo="Previsão do resultado">{formatarDataHora(e.previsaoResultado)}</Linha>
        )}
        {e.dataResultado && (
          <Linha rotulo="Data do resultado">
            {formatarDataHora(e.dataResultado)}
            {e.resultadoRegistradoPorNome && (
              <span className="text-muted"> · registrado por {e.resultadoRegistradoPorNome}</span>
            )}
          </Linha>
        )}
        {e.hipoteseDiagnostica && (
          <Linha rotulo="Hipótese diagnóstica">{e.hipoteseDiagnostica}</Linha>
        )}
        {e.observacoesLaboratorio && (
          <Linha rotulo="Observações para o laboratório">{e.observacoesLaboratorio}</Linha>
        )}
        {e.prontuarioId && (
          <Linha rotulo="Atendimento">
            <Link
              to="/prontuarios/$id"
              params={{ id: String(e.prontuarioId) }}
              className="text-primary-dark hover:underline"
            >
              Ver prontuário
            </Link>
          </Linha>
        )}
        {cancelado && (
          <Linha rotulo="Cancelamento">
            {e.dataCancelamento && formatarDataHora(e.dataCancelamento)}
            {e.canceladoPorNome && ` · ${e.canceladoPorNome}`}
            <span className="block text-muted">Motivo: {e.motivoCancelamento}</span>
          </Linha>
        )}
      </dl>

      {e.animalAlergias && (
        <p
          role="note"
          className="mx-4 mt-3 rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          ⚠️ Alergias: {e.animalAlergias}
        </p>
      )}

      <div className="flex flex-col gap-6 p-4">
        {editandoResultado ? (
          <ResultadoEditavel exame={e} onConcluir={() => setEditandoResultado(false)} />
        ) : (
          <Resultados exame={e} />
        )}
        <Arquivos exame={e} />
        {e.status === 'Concluido' && <Interpretacao exame={e} podeEditar={veterinario} />}
      </div>

      {!editandoResultado && (
        <footer className="flex flex-wrap justify-end gap-2 border-t border-divider p-4 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>
            🖨️ Imprimir
          </Button>
          {aguardando && veterinario && (
            <Button variant="outline" onClick={() => setCancelando(true)}>
              Cancelar solicitação
            </Button>
          )}
          {!cancelado && (
            <Button
              variant={aguardando ? 'primary' : 'outline'}
              onClick={() => setEditandoResultado(true)}
            >
              ✏️ {aguardando ? 'Registrar resultado' : 'Editar resultado'}
            </Button>
          )}
        </footer>
      )}

      <Dialogo
        aberto={cancelando}
        titulo="Cancelar solicitação"
        onFechar={() => setCancelando(false)}
      >
        <CancelarForm exame={e} onConcluir={() => setCancelando(false)} />
      </Dialogo>
    </article>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2 py-2.5 sm:grid-cols-[12rem_1fr]">
      <dt className="text-muted">{rotulo}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function TituloBloco({ icone, children }: { icone: string; children: React.ReactNode }) {
  return (
    <h3 className="mb-2 flex items-center gap-2 border-b border-divider pb-2 text-sm font-semibold">
      <span aria-hidden="true">{icone}</span> {children}
    </h3>
  );
}

function Resultados({ exame: e }: { exame: Exame }) {
  if (e.status !== 'Concluido')
    return (
      <section>
        <TituloBloco icone="📊">Resultados</TituloBloco>
        <p className="text-sm text-muted">
          {e.status === 'Cancelado' ? 'Exame cancelado.' : 'Aguardando o resultado do exame.'}
        </p>
      </section>
    );

  return (
    <section>
      <TituloBloco icone="📊">Resultados</TituloBloco>
      {e.parametros.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Parâmetro
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Resultado
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Referência
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {e.parametros.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2">{p.nome}</td>
                  <td
                    className={`px-3 py-2 font-semibold ${p.situacao === 'Normal' ? '' : 'text-danger'}`}
                  >
                    {p.resultado}
                  </td>
                  <td className="px-3 py-2 text-muted">{p.referencia}</td>
                  <td className="px-3 py-2">
                    <BadgeSituacaoParametro situacao={p.situacao} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {e.laudo && (
        <div className="mt-3">
          <p className="text-xs text-muted">Laudo</p>
          <p className="mt-1 whitespace-pre-line text-sm">{e.laudo}</p>
        </div>
      )}
      {!e.laudo && e.parametros.length === 0 && (
        <p className="text-sm text-muted">Resultado registrado nos arquivos anexados.</p>
      )}
    </section>
  );
}

const SITUACOES = Object.keys(SITUACAO_ROTULO) as SituacaoParametro[];

function ResultadoEditavel({ exame: e, onConcluir }: { exame: Exame; onConcluir: () => void }) {
  const registrar = useRegistrarResultado(e.id);
  const valoresIniciais = resultadoParaForm(e);
  // Primeiro registro de um exame com modelo conhecido: já traz as linhas usuais.
  if (valoresIniciais.parametros.length === 0 && PARAMETROS_SUGERIDOS[e.tipo])
    valoresIniciais.parametros = PARAMETROS_SUGERIDOS[e.tipo].map((p) => ({
      ...parametroVazio(),
      ...p,
    }));

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResultadoForm>({
    resolver: zodResolver(resultadoSchema),
    defaultValues: valoresIniciais,
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'parametros' });

  const enviar = handleSubmit((form) => {
    const dados = formParaResultado(form);
    if (!dados.laudo && dados.parametros.length === 0 && e.arquivos.length === 0) {
      toast.error('Informe o laudo, ao menos um parâmetro ou anexe o arquivo do resultado.');
      return;
    }
    registrar.mutate(dados, {
      onSuccess: () => {
        toast.success('Resultado registrado.');
        onConcluir();
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, ['laudo', 'parametros']))
          toast.error(mensagemDeErro(erro));
      },
    });
  });

  return (
    <form noValidate onSubmit={enviar} aria-label="Registrar resultado">
      <TituloBloco icone="📊">Resultados</TituloBloco>
      <p className="mb-3 text-xs text-muted">
        Preencha os parâmetros recebidos do laboratório (deixe a tabela vazia para exames só com
        laudo, como os de imagem).
      </p>

      {fields.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th scope="col" className="px-1 py-1 font-medium">
                  Parâmetro
                </th>
                <th scope="col" className="px-1 py-1 font-medium">
                  Resultado
                </th>
                <th scope="col" className="px-1 py-1 font-medium">
                  Referência
                </th>
                <th scope="col" className="px-1 py-1 font-medium">
                  Status
                </th>
                <th scope="col">
                  <span className="sr-only">Remover</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((campo, i) => {
                const erroLinha = errors.parametros?.[i];
                return (
                  <tr key={campo.id} className="align-top">
                    <td className="p-1">
                      <input
                        aria-label={`Parâmetro ${i + 1}`}
                        aria-invalid={!!erroLinha?.nome}
                        className={inputTextVariants({ invalido: !!erroLinha?.nome })}
                        {...register(`parametros.${i}.nome`)}
                      />
                    </td>
                    <td className="p-1">
                      <input
                        aria-label={`Resultado ${i + 1}`}
                        aria-invalid={!!erroLinha?.resultado}
                        className={inputTextVariants({ invalido: !!erroLinha?.resultado })}
                        {...register(`parametros.${i}.resultado`)}
                      />
                    </td>
                    <td className="p-1">
                      <input
                        aria-label={`Referência ${i + 1}`}
                        className={inputTextVariants()}
                        {...register(`parametros.${i}.referencia`)}
                      />
                    </td>
                    <td className="p-1">
                      <select
                        aria-label={`Status ${i + 1}`}
                        className={inputTextVariants()}
                        {...register(`parametros.${i}.situacao`)}
                      >
                        {SITUACOES.map((s) => (
                          <option key={s} value={s}>
                            {SITUACAO_ROTULO[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remover parâmetro ${i + 1}`}
                        onClick={() => remove(i)}
                      >
                        ✕
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {errors.parametros && (
            <p role="alert" className="mt-1 text-xs text-danger">
              Preencha o parâmetro e o resultado de cada linha.
            </p>
          )}
        </div>
      )}
      <Button variant="ghost" size="sm" onClick={() => append(parametroVazio())}>
        + Adicionar parâmetro
      </Button>

      <TextAreaField
        label="Laudo"
        wrapperClassName="mt-3"
        rows={4}
        placeholder="Descrição do resultado (obrigatória em exames de imagem)"
        erro={errors.laudo?.message}
        {...register('laudo')}
      />

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={registrar.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={registrar.isPending}>
          💾 Salvar resultado
        </Button>
      </div>
    </form>
  );
}

// RF15: "anexar e visualizar resultados". Os arquivos só saem pela API autenticada.
function Arquivos({ exame: e }: { exame: Exame }) {
  const anexar = useAnexarArquivo(e.id);
  const remover = useRemoverArquivo(e.id);
  const campo = useRef<HTMLInputElement>(null);

  const aoEscolher = (evento: ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
      toast.error('O arquivo excede o limite de 10 MB.');
      return;
    }
    anexar.mutate(arquivo, {
      onSuccess: () => toast.success('Arquivo anexado.'),
      onError: (erro) => toast.error(mensagemDeErro(erro)),
    });
  };

  // A janela é aberta no clique (antes da requisição) para o navegador não a tratar como pop-up.
  const abrir = async (arquivoId: number) => {
    const janela = window.open('', '_blank');
    try {
      const blob = await examesService.baixarArquivo(e.id, arquivoId);
      const url = URL.createObjectURL(blob);
      if (janela) janela.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (erro) {
      janela?.close();
      toast.error(mensagemDeErro(erro));
    }
  };

  if (e.status === 'Cancelado' && e.arquivos.length === 0) return null;

  return (
    <section>
      <TituloBloco icone="📎">Arquivos do resultado</TituloBloco>
      {e.arquivos.length === 0 ? (
        <p className="text-sm text-muted">Nenhum arquivo anexado.</p>
      ) : (
        <ul aria-label="Arquivos do resultado" className="flex flex-col gap-2">
          {e.arquivos.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {a.tipoConteudo === 'application/pdf' ? '📄' : '🖼️'} {a.nomeOriginal}
                </span>
                <span className="block text-xs text-muted">
                  {formatarTamanho(a.tamanhoBytes)} · {formatarDataHora(a.dataEnvio)} ·{' '}
                  {a.enviadoPorNome}
                </span>
              </span>
              <span className="flex gap-1 print:hidden">
                <Button variant="outline" size="sm" onClick={() => abrir(a.id)}>
                  Abrir
                </Button>
                {e.status === 'Solicitado' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remover ${a.nomeOriginal}`}
                    loading={remover.isPending && remover.variables === a.id}
                    onClick={() =>
                      remover.mutate(a.id, {
                        onSuccess: () => toast.success('Arquivo removido.'),
                        onError: (erro) => toast.error(mensagemDeErro(erro)),
                      })
                    }
                  >
                    Remover
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {e.status !== 'Cancelado' && (
        <div className="mt-2 print:hidden">
          <input
            ref={campo}
            type="file"
            accept={TIPOS_ARQUIVO_ACEITOS}
            onChange={aoEscolher}
            aria-label="Arquivo do resultado"
            className="sr-only"
          />
          <Button
            variant="ghost"
            size="sm"
            loading={anexar.isPending}
            onClick={() => campo.current?.click()}
          >
            + Anexar arquivo (PDF, JPG ou PNG, até 10 MB)
          </Button>
        </div>
      )}
    </section>
  );
}

function formatarTamanho(bytes: number) {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

function Interpretacao({ exame: e, podeEditar }: { exame: Exame; podeEditar: boolean }) {
  const interpretar = useInterpretarExame(e.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
    reset,
  } = useForm<{ interpretacao: string }>({
    resolver: zodResolver(interpretacaoSchema),
    defaultValues: { interpretacao: e.interpretacao ?? '' },
  });

  const autoria = e.interpretadoPorNome && e.dataInterpretacao && (
    <p className="mt-1 text-xs text-muted">
      {e.interpretadoPorNome} · {formatarDataHora(e.dataInterpretacao)}
    </p>
  );

  if (!podeEditar)
    return (
      <section>
        <TituloBloco icone="📝">Interpretação do veterinário</TituloBloco>
        {e.interpretacao ? (
          <>
            <p className="whitespace-pre-line rounded-xl bg-surface-muted p-3 text-sm">
              {e.interpretacao}
            </p>
            {autoria}
          </>
        ) : (
          <p className="text-sm text-muted">Ainda não interpretado por um veterinário.</p>
        )}
      </section>
    );

  const enviar = handleSubmit(({ interpretacao }) =>
    interpretar.mutate(interpretacao, {
      onSuccess: (salvo) => {
        reset({ interpretacao: salvo.interpretacao ?? '' });
        toast.success('Interpretação salva.');
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, ['interpretacao']))
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} aria-label="Interpretação do veterinário">
      <TituloBloco icone="📝">Interpretação do veterinário</TituloBloco>
      <TextAreaField
        label="Interpretação"
        rows={4}
        erro={errors.interpretacao?.message}
        {...register('interpretacao')}
      />
      {autoria}
      <div className="mt-3 flex justify-end print:hidden">
        <Button type="submit" loading={interpretar.isPending} disabled={!isDirty}>
          💾 Salvar interpretação
        </Button>
      </div>
    </form>
  );
}

function CancelarForm({ exame: e, onConcluir }: { exame: Exame; onConcluir: () => void }) {
  const cancelar = useCancelarExame(e.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<{ motivo: string }>({
    resolver: zodResolver(cancelamentoExameSchema),
    defaultValues: { motivo: '' },
  });

  const enviar = handleSubmit(({ motivo }) =>
    cancelar.mutate(motivo, {
      onSuccess: () => {
        toast.success('Solicitação cancelada.');
        onConcluir();
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, ['motivo'])) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-4">
      <p className="text-sm text-muted">
        O exame <strong>{e.tipo}</strong> de {e.animalNome} será cancelado. O registro é mantido no
        histórico com o motivo informado.
      </p>
      <TextAreaField
        label="Motivo do cancelamento"
        obrigatorio
        rows={3}
        erro={errors.motivo?.message}
        {...register('motivo')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={cancelar.isPending}>
          Voltar
        </Button>
        <Button type="submit" variant="secondary" loading={cancelar.isPending}>
          Cancelar exame
        </Button>
      </div>
    </form>
  );
}
