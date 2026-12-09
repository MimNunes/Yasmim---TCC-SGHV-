import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import {
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { Campo, inputTextVariants, TextAreaField } from '../../components/InputText';
import { Carregando, Dado, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { useProntuario } from '../../hooks/useProntuarios';
import { useEmitirReceituario } from '../../hooks/useReceituarios';
import { formatarQuantidade, nomeCompleto } from '../../models/estoque';
import {
  formParaReceituario,
  itemVazio,
  quantidadeDigitada,
  type ReceituarioForm,
  receituarioSchema,
  receituarioVazio,
} from '../../schemas/receituario';
import { mensagemDeErro } from '../../services/api';
import { estoqueService } from '../../services/estoque';
import { formatarPeso, idade } from '../../utils/formatadores';

// Emissão de receituário (RF06), a partir do prontuário em atendimento. Sem protótipo.
export function EmitirReceituario({ prontuarioId }: { prontuarioId: number }) {
  const { data: p, isLoading, isError, error, refetch } = useProntuario(prontuarioId);
  if (isLoading) return <Carregando />;
  if (isError || !p)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;
  if (p.encerrado)
    return (
      <ErroCarregamento mensagem="O atendimento já foi encerrado. Receituários são emitidos durante o atendimento." />
    );

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="📄"
        titulo="Emitir receituário"
        subtitulo={`${p.animalNome} · responsável ${p.tutorNome}`}
        acoes={
          <Link
            to="/prontuarios/$id"
            params={{ id: String(prontuarioId) }}
            className="text-sm font-medium text-primary-dark hover:underline"
          >
            ← Voltar ao prontuário
          </Link>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <Formulario prontuarioId={prontuarioId} alergias={p.animalAlergias} />
        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          {p.animalAlergias && (
            <div role="note" className="rounded-2xl bg-danger-soft p-4 text-sm text-danger">
              <p className="font-semibold">⚠️ Alergias</p>
              <p className="mt-1 whitespace-pre-line">{p.animalAlergias}</p>
            </div>
          )}
          <Secao icone="🐾" titulo="Paciente">
            <dl className="grid gap-3">
              <Dado rotulo="Nome">{p.animalNome}</Dado>
              <Dado rotulo="Espécie e raça">
                {[p.animalEspecie, p.animalRaca].filter(Boolean).join(' · ')}
              </Dado>
              <Dado rotulo="Idade">{idade(p.animalDataNascimento)}</Dado>
              <Dado rotulo="Peso">{formatarPeso(p.animalPeso)}</Dado>
            </dl>
          </Secao>
        </aside>
      </div>
    </main>
  );
}

function Formulario({ prontuarioId, alergias }: { prontuarioId: number; alergias: string | null }) {
  const navigate = useNavigate();
  const emitir = useEmitirReceituario();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ReceituarioForm>({
    resolver: zodResolver(receituarioSchema),
    defaultValues: receituarioVazio(),
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' });

  const enviar = handleSubmit((f) =>
    emitir.mutate(formParaReceituario(prontuarioId, f), {
      onSuccess: (r) => {
        const dispensados = r.itens.filter((i) => i.quantidadeDispensada).length;
        toast.success(
          dispensados
            ? `Receituário emitido. ${dispensados} medicamento(s) baixado(s) do estoque.`
            : 'Receituário emitido.',
        );
        navigate({ to: '/receituarios/$id', params: { id: String(r.id) } });
      },
      // RN13/RN14: a API explica qual medicamento está indisponível ou vencido.
      onError: (erro) => toast.error(mensagemDeErro(erro), { duration: 10_000 }),
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="flex min-w-0 flex-col gap-4">
      <Secao icone="💊" titulo="Medicamentos prescritos">
        <ol className="flex flex-col gap-4">
          {fields.map((campo, i) => (
            <LinhaMedicamento
              key={campo.id}
              indice={i}
              control={control}
              register={register}
              setValue={setValue}
              errors={errors}
              podeRemover={fields.length > 1}
              alergias={alergias}
              onRemover={() => remove(i)}
            />
          ))}
        </ol>
        {errors.itens?.root && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {errors.itens.root.message}
          </p>
        )}
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => append(itemVazio())}>
          + Adicionar medicamento
        </Button>
      </Secao>

      <Secao icone="📝" titulo="Orientações ao responsável">
        <TextAreaField
          label="Orientações gerais"
          rows={3}
          placeholder="Ex.: oferecer os medicamentos com alimento; retornar em 7 dias"
          erro={errors.orientacoes?.message}
          {...register('orientacoes')}
        />
      </Secao>

      <p className="text-xs text-muted">
        Medicamentos dispensados pela clínica são baixados do estoque na emissão (RN13), só de lotes
        dentro da validade (RN14). O receituário emitido não pode ser alterado.
      </p>
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => navigate({ to: '/prontuarios/$id', params: { id: String(prontuarioId) } })}
          disabled={emitir.isPending}
        >
          Cancelar
        </Button>
        <Button type="submit" loading={emitir.isPending}>
          📄 Emitir receituário
        </Button>
      </div>
    </form>
  );
}

function LinhaMedicamento({
  indice: i,
  control,
  register,
  setValue,
  errors,
  podeRemover,
  onRemover,
  alergias,
}: {
  indice: number;
  control: Control<ReceituarioForm>;
  register: UseFormRegister<ReceituarioForm>;
  setValue: UseFormSetValue<ReceituarioForm>;
  errors: FieldErrors<ReceituarioForm>;
  podeRemover: boolean;
  alergias: string | null;
  onRemover: () => void;
}) {
  const item = useWatch({ control, name: `itens.${i}` });
  const erro = errors.itens?.[i];
  const n = i + 1;
  const quantidade = quantidadeDigitada(item.quantidade);
  // RN13: aviso antecipado; a API confere de novo na emissão.
  const indisponivel =
    item.itemEstoqueId &&
    item.dispensar &&
    item.disponivel !== null &&
    !Number.isNaN(quantidade) &&
    quantidade > item.disponivel;

  const vincular = (escolhido: {
    id: number;
    nome: string;
    unidade: string;
    disponivel: number;
  }) => {
    setValue(`itens.${i}.itemEstoqueId`, escolhido.id);
    setValue(`itens.${i}.medicamento`, escolhido.nome, { shouldValidate: true });
    setValue(`itens.${i}.unidade`, escolhido.unidade);
    setValue(`itens.${i}.disponivel`, escolhido.disponivel);
    setValue(`itens.${i}.dispensar`, escolhido.disponivel > 0);
  };
  const desvincular = () => {
    setValue(`itens.${i}.itemEstoqueId`, null);
    setValue(`itens.${i}.disponivel`, null);
    setValue(`itens.${i}.unidade`, '');
    setValue(`itens.${i}.dispensar`, false);
    setValue(`itens.${i}.quantidade`, '');
  };

  return (
    <li aria-label={`Medicamento ${n}`} className="rounded-2xl border border-border p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-muted">Medicamento {n}</span>
        {podeRemover && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRemover}
            aria-label={`Remover medicamento ${n}`}
          >
            Remover
          </Button>
        )}
      </div>

      {item.itemEstoqueId ? (
        <Campo label="Medicamento" obrigatorio>
          {(aria) => (
            <div
              id={aria.id}
              className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl border border-primary bg-primary-soft px-3 py-2 text-sm"
            >
              <span>
                <strong>{item.medicamento}</strong>
                <span className="text-muted">
                  {' '}
                  · do estoque ·{' '}
                  {item.disponivel
                    ? `${formatarQuantidade(item.disponivel, item.unidade)} disponíveis`
                    : 'sem estoque dentro da validade'}
                </span>
              </span>
              <Button variant="ghost" size="sm" onClick={desvincular}>
                Trocar
              </Button>
            </div>
          )}
        </Campo>
      ) : (
        <BuscaMedicamento
          indice={i}
          register={register}
          erro={erro?.medicamento?.message}
          texto={item.medicamento}
          onEscolher={vincular}
        />
      )}

      <TextAreaField
        label="Posologia"
        obrigatorio
        wrapperClassName="mt-3"
        rows={2}
        placeholder="Ex.: 1 comprimido a cada 12 horas, por 7 dias"
        erro={erro?.posologia?.message}
        {...register(`itens.${i}.posologia`)}
      />

      {item.itemEstoqueId && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex h-11 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary-dark"
              {...register(`itens.${i}.dispensar`)}
            />
            Dispensar pela clínica (baixa no estoque)
          </label>
          {item.dispensar && (
            <Campo
              label={`Quantidade (${item.unidade})`}
              obrigatorio
              erro={erro?.quantidade?.message}
            >
              {(aria) => (
                <input
                  {...aria}
                  inputMode="decimal"
                  className={inputTextVariants({ invalido: !!erro?.quantidade, className: 'w-40' })}
                  {...register(`itens.${i}.quantidade`)}
                />
              )}
            </Campo>
          )}
        </div>
      )}
      {alergiaRelacionada(item.medicamento, alergias) && (
        <p
          role="alert"
          className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
        >
          ⚠️ Atenção: o paciente tem alergia registrada a “
          {alergiaRelacionada(item.medicamento, alergias)}”. Confira antes de prescrever.
        </p>
      )}
      {indisponivel && (
        <p role="alert" className="mt-2 rounded-xl bg-warning-soft px-3 py-2 text-xs text-warning">
          Indisponível: só há {formatarQuantidade(item.disponivel ?? 0, item.unidade)} dentro da
          validade (RN13). Reduza a quantidade ou desmarque "dispensar" para o responsável adquirir.
        </p>
      )}
    </li>
  );
}

// Segurança: avisa quando o nome do medicamento contém um termo das alergias cadastradas (ex.: "Dipirona").
// Comparação simples por palavra, sem acentos; não substitui a conferência do veterinário.
function alergiaRelacionada(medicamento: string, alergias: string | null) {
  if (!alergias || !medicamento.trim()) return null;
  const normalizar = (t: string) =>
    t
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const nome = normalizar(medicamento);
  return (
    alergias
      .split(/[,;\n]|\s+e\s+/)
      .map((a) => a.trim())
      .find((a) => a.length >= 4 && nome.includes(normalizar(a))) ?? null
  );
}

// Busca no estoque pelo nome digitado; sem escolher uma sugestão, vale o nome livre (medicamento externo).
function BuscaMedicamento({
  indice: i,
  register,
  erro,
  texto,
  onEscolher,
}: {
  indice: number;
  register: UseFormRegister<ReceituarioForm>;
  erro?: string;
  texto: string;
  onEscolher: (item: { id: number; nome: string; unidade: string; disponivel: number }) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const termo = useDebounce(texto.trim());
  const sugestoes = useQuery({
    queryKey: ['estoque', 'lista', { busca: termo, tipo: 'Medicamento', sugestao: true }],
    queryFn: () => estoqueService.listar({ busca: termo, tipo: 'Medicamento', tamanhoPagina: 6 }),
    enabled: aberto && termo.length >= 2,
  });
  const campo = register(`itens.${i}.medicamento`);

  return (
    <Campo label="Medicamento" obrigatorio erro={erro}>
      {(aria) => (
        <div className="relative">
          <input
            {...aria}
            autoComplete="off"
            placeholder="Busque no estoque ou digite o nome para o responsável adquirir"
            className={inputTextVariants({ invalido: !!erro })}
            {...campo}
            onChange={(e) => {
              campo.onChange(e);
              setAberto(true);
            }}
          />
          {aberto && termo.length >= 2 && (sugestoes.data?.itens.length ?? 0) > 0 && (
            <ul
              aria-label="Medicamentos do estoque"
              className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
            >
              {sugestoes.data?.itens.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onEscolher({
                        id: m.id,
                        nome: nomeCompleto(m),
                        unidade: m.unidade,
                        disponivel: m.disponivel,
                      });
                      setAberto(false);
                    }}
                    className="w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-surface-muted"
                  >
                    <span className="font-medium">{nomeCompleto(m)}</span>
                    <span className={m.disponivel > 0 ? 'text-muted' : 'text-danger'}>
                      {' '}
                      ·{' '}
                      {m.disponivel > 0
                        ? `${formatarQuantidade(m.disponivel, m.unidade)} disponíveis`
                        : 'sem estoque dentro da validade'}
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
