import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { InputText, TextAreaField } from '../../components/InputText';
import { SeletorResponsavel } from '../../components/SeletorResponsavel';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useAnimal, useSalvarAnimal } from '../../hooks/useAnimais';
import { ESPECIES_SUGERIDAS, SEXO_ROTULO, type SexoAnimal } from '../../models/animal';
import {
  type AnimalForm,
  type AnimalFormEntrada,
  animalFormVazio,
  animalParaForm,
  animalSchema,
  formParaRequest,
} from '../../schemas/animal';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { hojeIso } from '../../utils/formatadores';

const CAMPOS = [
  'tutorId',
  'nome',
  'especie',
  'raca',
  'sexo',
  'dataNascimento',
  'peso',
  'microchip',
  'alergias',
  'observacoesClinicas',
] as const;

// Cadastro e edição de paciente — RF01, RN01, RN03.
export function PacienteForm({ id, tutorId }: { id?: number; tutorId?: number }) {
  if (!id) return <Formulario valores={animalFormVazio(tutorId)} tutorBloqueado={!!tutorId} />;
  return <FormularioEdicao id={id} />;
}

function FormularioEdicao({ id }: { id: number }) {
  const { data: animal, isLoading, isError, error, refetch } = useAnimal(id);
  if (isLoading) return <Carregando />;
  if (isError || !animal)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;
  return <Formulario key={animal.id} id={id} valores={animalParaForm(animal)} />;
}

function Formulario({
  id,
  valores,
  tutorBloqueado,
}: {
  id?: number;
  valores: Partial<AnimalFormEntrada>;
  tutorBloqueado?: boolean;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const salvar = useSalvarAnimal(id);
  const idEspecies = useId();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AnimalFormEntrada, unknown, AnimalForm>({
    resolver: zodResolver(animalSchema),
    defaultValues: valores,
  });

  const enviar = handleSubmit((dados) =>
    salvar.mutate(formParaRequest(dados), {
      onSuccess: (salvo) => {
        toast.success(id ? 'Paciente atualizado.' : 'Paciente cadastrado.');
        navigate({ to: '/cadastros/pacientes/$id', params: { id: String(salvo.id) } });
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS)) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <>
      <PageHeader
        icone="🐾"
        titulo={id ? 'Editar paciente' : 'Novo paciente'}
        subtitulo={
          id ? 'Atualize os dados do paciente' : 'Preencha os dados para cadastrar um novo paciente'
        }
      />

      <form noValidate onSubmit={enviar} className="flex max-w-4xl flex-col gap-4">
        <Secao icone="👤" titulo="Responsável">
          <Controller
            name="tutorId"
            control={control}
            render={({ field }) => (
              <SeletorResponsavel
                value={field.value}
                onChange={field.onChange}
                erro={errors.tutorId?.message}
                bloqueado={tutorBloqueado}
              />
            )}
          />
        </Secao>

        <Secao icone="🐾" titulo="Dados do paciente">
          <div className="grid gap-4 md:grid-cols-4">
            <InputText
              label="Nome"
              obrigatorio
              placeholder="Ex.: Thor"
              erro={errors.nome?.message}
              wrapperClassName="md:col-span-2"
              {...register('nome')}
            />
            <InputText
              label="Espécie"
              obrigatorio
              list={idEspecies}
              placeholder="Ex.: Canina"
              erro={errors.especie?.message}
              {...register('especie')}
            />
            <datalist id={idEspecies}>
              {ESPECIES_SUGERIDAS.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <InputText
              label="Raça"
              placeholder="Ex.: Labrador"
              erro={errors.raca?.message}
              {...register('raca')}
            />

            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-xs font-medium text-muted">
                Sexo{' '}
                <span aria-hidden="true" className="text-danger">
                  *
                </span>
              </legend>
              <div className="flex h-11 items-center gap-4">
                {(Object.keys(SEXO_ROTULO) as SexoAnimal[]).map((s) => (
                  <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      value={s}
                      className="size-4 accent-primary-dark"
                      {...register('sexo')}
                    />
                    {SEXO_ROTULO[s]}
                  </label>
                ))}
              </div>
              {errors.sexo && <p className="text-xs text-danger">{errors.sexo.message}</p>}
            </fieldset>
            <InputText
              label="Data de nascimento"
              obrigatorio
              type="date"
              max={hojeIso()}
              erro={errors.dataNascimento?.message}
              {...register('dataNascimento')}
            />
            <InputText
              label="Peso (kg)"
              inputMode="decimal"
              placeholder="Ex.: 12,5"
              erro={errors.peso?.message}
              {...register('peso')}
            />
            <InputText
              label="Microchip"
              placeholder="Opcional"
              erro={errors.microchip?.message}
              {...register('microchip')}
            />
          </div>
        </Secao>

        <Secao icone="🩺" titulo="Informações clínicas">
          <div className="grid gap-4">
            <InputText
              label="Alergias"
              placeholder="Ex.: dipirona, frango"
              erro={errors.alergias?.message}
              {...register('alergias')}
            />
            <TextAreaField
              label="Observações clínicas"
              placeholder="Condições pré-existentes, comportamento, cuidados especiais…"
              erro={errors.observacoesClinicas?.message}
              {...register('observacoesClinicas')}
            />
          </div>
        </Secao>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => router.history.back()}
            disabled={salvar.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={salvar.isPending}>
            💾 Salvar paciente
          </Button>
        </div>
      </form>
    </>
  );
}
