import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { tv } from 'tailwind-variants';
import { Button } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import { SeletorPaciente } from '../../components/SeletorPaciente';
import { Dado, PageHeader, Secao } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useSolicitarExame } from '../../hooks/useExames';
import {
  CATALOGO_EXAMES,
  CATEGORIA_ICONE,
  CATEGORIA_ROTULO,
  type CategoriaExame,
  PRAZOS_RESULTADO,
  PRIORIDADE_ROTULO,
  type PrioridadeExame,
} from '../../models/exame';
import {
  formParaSolicitacao,
  type SolicitarExameForm,
  solicitarExameSchema,
  solicitarExameVazio,
} from '../../schemas/exame';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { agoraBrasilia, formatarData } from '../../utils/formatadores';

// Solicitação de exame (RF15) — protótipo Latex/imagens/Diagramas/"Solicitar Exame.jpeg".

const CAMPOS = [
  'animalId',
  'tipo',
  'categoria',
  'prioridade',
  'prazoHoras',
  'hipoteseDiagnostica',
  'observacoesLaboratorio',
] as const;

const CATEGORIAS = Object.keys(CATEGORIA_ROTULO) as CategoriaExame[];
const PRIORIDADES = Object.keys(PRIORIDADE_ROTULO) as PrioridadeExame[];

type Props = {
  // Pré-preenchimento: "Solicitar exame" no prontuário, no paciente ou na pesquisa.
  animalId?: number;
  prontuarioId?: number;
};

export function SolicitarExame({ animalId, prontuarioId }: Props) {
  const navigate = useNavigate();
  const router = useRouter();
  const { usuario } = useAuth();
  const solicitar = useSolicitarExame();

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SolicitarExameForm>({
    resolver: zodResolver(solicitarExameSchema),
    defaultValues: solicitarExameVazio(animalId),
  });

  const categoria = watch('categoria');
  const tipo = watch('tipo');
  const catalogo = categoria === 'Outros' ? [] : CATALOGO_EXAMES[categoria];

  const enviar = handleSubmit((dados) =>
    solicitar.mutate(formParaSolicitacao(dados, prontuarioId), {
      onSuccess: (exame) => {
        toast.success(`${exame.tipo} solicitado para ${exame.animalNome}.`);
        navigate(
          prontuarioId
            ? { to: '/prontuarios/$id', params: { id: String(prontuarioId) } }
            : { to: '/exames', search: { id: exame.id } },
        );
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS)) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <main className="flex-1 p-4 md:p-6">
      <nav aria-label="Trilha" className="mb-2 text-xs text-muted">
        <Link to="/exames" className="hover:text-primary-dark hover:underline">
          Exames
        </Link>{' '}
        › Solicitar exame
      </nav>
      <PageHeader
        icone="🔬"
        titulo="Solicitar exame"
        subtitulo="Preencha os dados para solicitar um novo exame laboratorial ou de imagem"
      />

      <form noValidate onSubmit={enviar} className="flex max-w-5xl flex-col gap-4">
        <Secao icone="🐾" titulo="Paciente e responsável">
          <div className="grid gap-4">
            <Controller
              name="animalId"
              control={control}
              render={({ field }) => (
                <SeletorPaciente
                  value={field.value}
                  onChange={field.onChange}
                  erro={errors.animalId?.message}
                  bloqueado={!!animalId}
                />
              )}
            />
            {prontuarioId && (
              <p className="text-xs text-muted">
                O exame ficará registrado no prontuário do atendimento em andamento (RF04).
              </p>
            )}
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dado rotulo="Veterinário solicitante">{usuario?.nome}</Dado>
              <Dado rotulo="Data da solicitação">{formatarData(agoraBrasilia().data)}</Dado>
            </dl>
          </div>
        </Secao>

        <Secao icone="🔬" titulo="Tipo de exame">
          <fieldset>
            <legend className="sr-only">Categoria</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS.map((c) => (
                <label key={c} className={chipVariants()}>
                  <input
                    type="radio"
                    value={c}
                    className={radioSobreposto}
                    {...register('categoria', { onChange: () => setValue('tipo', '') })}
                  />
                  <span aria-hidden="true">{CATEGORIA_ICONE[c]}</span> {CATEGORIA_ROTULO[c]}
                </label>
              ))}
              {tipo && (
                <span className="inline-flex items-center gap-1 rounded-full border border-info/40 bg-info-soft px-3 py-1.5 text-xs font-semibold text-info">
                  {tipo}
                  <button
                    type="button"
                    aria-label={`Remover ${tipo}`}
                    onClick={() => setValue('tipo', '')}
                    className="cursor-pointer px-1"
                  >
                    ×
                  </button>
                </span>
              )}
            </div>
          </fieldset>

          {categoria === 'Outros' ? (
            <InputText
              label="Nome do exame"
              obrigatorio
              wrapperClassName="mt-4"
              placeholder="Ex.: dosagem de cortisol"
              erro={errors.tipo?.message}
              {...register('tipo')}
            />
          ) : (
            <fieldset className="mt-4">
              <legend className="sr-only">Exame</legend>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {catalogo.map((item) => {
                  const idDescricao = `exame-${item.tipo.replace(/\W/g, '')}`;
                  return (
                    <label key={item.tipo} className={cartaoVariants()}>
                      <input
                        type="radio"
                        value={item.tipo}
                        className={radioSobreposto}
                        aria-label={item.tipo}
                        aria-describedby={idDescricao}
                        {...register('tipo')}
                      />
                      <span aria-hidden="true" className="text-xl">
                        {item.icone}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{item.tipo}</span>
                        <span id={idDescricao} className="block text-xs text-muted">
                          {item.descricao}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.tipo && (
                <p role="alert" className="mt-2 text-xs text-danger">
                  {errors.tipo.message}
                </p>
              )}
            </fieldset>
          )}
        </Secao>

        <Secao icone="⚠️" titulo="Prioridade e observações">
          <div className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-[auto_16rem]">
              <fieldset>
                <legend className="mb-1.5 text-xs font-medium text-muted">
                  Prioridade{' '}
                  <span aria-hidden="true" className="text-danger">
                    *
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {PRIORIDADES.map((p) => (
                    <label key={p} className={prioridadeVariants()}>
                      <input
                        type="radio"
                        value={p}
                        className={radioSobreposto}
                        {...register('prioridade')}
                      />
                      {PRIORIDADE_ROTULO[p]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <SelectField
                label="Previsão de resultado"
                erro={errors.prazoHoras?.message}
                {...register('prazoHoras')}
              >
                <option value="">Não informada</option>
                {PRAZOS_RESULTADO.map((p) => (
                  <option key={p.horas} value={p.horas}>
                    {p.rotulo}
                  </option>
                ))}
              </SelectField>
            </div>
            <InputText
              label="Hipótese diagnóstica / suspeita clínica"
              placeholder="Ex.: suspeita de anemia hemolítica, investigação de hepatopatia…"
              erro={errors.hipoteseDiagnostica?.message}
              {...register('hipoteseDiagnostica')}
            />
            <TextAreaField
              label="Observações para o laboratório"
              placeholder="Informações relevantes para a realização do exame (medicamentos em uso, jejum…)"
              erro={errors.observacoesLaboratorio?.message}
              {...register('observacoesLaboratorio')}
            />
          </div>
        </Secao>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => router.history.back()}
            disabled={solicitar.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={solicitar.isPending}>
            Enviar solicitação
          </Button>
        </div>
      </form>
    </main>
  );
}

// Opções com <input type="radio"> escondido: o estilo de selecionado vem do :has(:checked)
// e o foco do teclado continua visível no rótulo.
// Rádio transparente cobrindo o cartão inteiro: o clique cai nele e o leitor de tela o anuncia.
const radioSobreposto = 'absolute inset-0 cursor-pointer appearance-none rounded-[inherit]';

const selecionavel =
  'relative cursor-pointer has-[:checked]:border-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary-dark';

const chipVariants = tv({
  base: `inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted hover:bg-surface-muted has-[:checked]:bg-primary-soft has-[:checked]:font-semibold has-[:checked]:text-primary-dark ${selecionavel}`,
});

const cartaoVariants = tv({
  base: `flex items-start gap-3 rounded-xl border border-border bg-surface-muted p-3 hover:bg-surface has-[:checked]:bg-primary-soft ${selecionavel}`,
});

const prioridadeVariants = tv({
  base: `inline-flex h-10 items-center rounded-xl border border-border bg-surface-muted px-4 text-sm hover:bg-surface has-[:checked]:bg-primary-soft has-[:checked]:font-semibold has-[:checked]:text-primary-dark ${selecionavel}`,
});
