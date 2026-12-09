import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import axios from 'axios';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, buttonVariants } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import {
  useAgendarComoTutor,
  useMeuCadastro,
  useVeterinariosParaTutor,
} from '../../hooks/useAreaTutor';
import { TIPOS_AGENDAVEIS_TUTOR } from '../../models/areaTutor';
import { DURACAO_PADRAO, TIPO_CONSULTA_ROTULO } from '../../models/consulta';
import {
  type ConsultaFormEntrada,
  type ConsultaForm as ConsultaFormValores,
  consultaFormVazio,
  consultaSchema,
  formParaRequest,
} from '../../schemas/consulta';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { agoraBrasilia, somarMinutos } from '../../utils/formatadores';

const CAMPOS = ['animalId', 'veterinarioId', 'tipo', 'motivo', 'observacoes'] as const;

// Agendamento pelo tutor: mesmas regras da agenda (RN04, conferida pela API), com a duração padrão
// de 30 minutos e só os tipos de atendimento que o tutor pode marcar.
export function AgendarTutor({ animalId }: { animalId?: number }) {
  const cadastro = useMeuCadastro();

  if (cadastro.isLoading) return <Carregando />;
  if (cadastro.isError || !cadastro.data)
    return (
      <ErroCarregamento
        mensagem={mensagemDeErro(cadastro.error)}
        onTentarNovamente={cadastro.refetch}
      />
    );

  const animais = cadastro.data.animais;
  const inicial = animais.some((a) => a.id === animalId)
    ? animalId
    : animais.length === 1
      ? animais[0].id
      : undefined;

  return <Formulario animais={animais} animalId={inicial} />;
}

function Formulario({
  animais,
  animalId,
}: {
  animais: { id: number; nome: string; especie: string }[];
  animalId?: number;
}) {
  const navigate = useNavigate();
  const agendar = useAgendarComoTutor();
  const veterinarios = useVeterinariosParaTutor();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<ConsultaFormEntrada, unknown, ConsultaFormValores>({
    resolver: zodResolver(consultaSchema),
    defaultValues: consultaFormVazio({ animalId }),
  });

  const hora = watch('hora');
  const hoje = agoraBrasilia().data;

  const enviar = handleSubmit((dados) =>
    agendar.mutate(formParaRequest({ ...dados, duracaoMinutos: String(DURACAO_PADRAO) }), {
      onSuccess: () => {
        toast.success('Consulta agendada.');
        navigate({ to: '/minha-area' });
      },
      onError: (erro) => {
        // RN04: horário ocupado aparece junto ao campo de horário.
        if (axios.isAxiosError(erro) && erro.response?.status === 409) {
          setError('hora', { type: 'server', message: mensagemDeErro(erro) });
          return;
        }
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS)) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🗓️"
        titulo="Agendar consulta"
        subtitulo="Escolha o paciente, o veterinário e o horário"
      />

      <form noValidate onSubmit={enviar} className="flex max-w-3xl flex-col gap-4">
        <Secao icone="🗓️" titulo="Consulta">
          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              label="Paciente"
              obrigatorio
              erro={errors.animalId?.message}
              {...register('animalId', { valueAsNumber: true })}
            >
              <option value="">Selecione…</option>
              {animais.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} ({a.especie})
                </option>
              ))}
            </SelectField>
            <SelectField label="Tipo de atendimento" obrigatorio {...register('tipo')}>
              {TIPOS_AGENDAVEIS_TUTOR.map((t) => (
                <option key={t} value={t}>
                  {TIPO_CONSULTA_ROTULO[t]}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Veterinário"
              obrigatorio
              erro={errors.veterinarioId?.message}
              wrapperClassName="md:col-span-2"
              {...register('veterinarioId')}
            >
              <option value="">Selecione…</option>
              {veterinarios.data?.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                  {v.especialidade ? ` — ${v.especialidade}` : ''}
                </option>
              ))}
            </SelectField>
            <InputText
              label="Data"
              obrigatorio
              type="date"
              min={hoje}
              erro={errors.data?.message}
              {...register('data')}
            />
            <InputText
              label="Horário"
              obrigatorio
              type="time"
              step={300}
              erro={errors.hora?.message}
              {...register('hora')}
            />
            <p className="text-sm text-muted md:col-span-2" aria-live="polite">
              Duração de {DURACAO_PADRAO} minutos
              {hora ? ` (término previsto às ${somarMinutos(hora, DURACAO_PADRAO)})` : ''}.
            </p>
            <InputText
              label="Motivo"
              placeholder="Ex.: vacina anual, check-up, retorno"
              erro={errors.motivo?.message}
              wrapperClassName="md:col-span-2"
              {...register('motivo')}
            />
            <TextAreaField
              label="Observações"
              erro={errors.observacoes?.message}
              wrapperClassName="md:col-span-2"
              {...register('observacoes')}
            />
          </div>
        </Secao>

        <div className="flex justify-end gap-2">
          <Link to="/minha-area" className={buttonVariants({ variant: 'outline' })}>
            Voltar
          </Link>
          <Button type="submit" loading={agendar.isPending}>
            💾 Agendar consulta
          </Button>
        </div>
      </form>
    </main>
  );
}
