import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useRouter } from '@tanstack/react-router';
import axios from 'axios';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import { SeletorPaciente } from '../../components/SeletorPaciente';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useConsulta, useSalvarConsulta } from '../../hooks/useConsultas';
import { useVeterinarios } from '../../hooks/usePainel';
import { DURACAO_PADRAO, DURACOES, podeAlterar, TIPO_CONSULTA_ROTULO } from '../../models/consulta';
import {
  type ConsultaFormEntrada,
  type ConsultaForm as ConsultaFormValores,
  consultaFormVazio,
  consultaParaForm,
  consultaSchema,
  formParaRequest,
} from '../../schemas/consulta';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { agoraBrasilia, partesBrasilia, somarMinutos } from '../../utils/formatadores';

const CAMPOS = ['animalId', 'veterinarioId', 'tipo', 'motivo', 'observacoes'] as const;

type Props = {
  id?: number;
  // Pré-preenchimento ao agendar a partir de outra tela.
  animalId?: number;
  data?: string;
  veterinarioId?: number;
};

// Agendar (sem id) e reagendar (com id) — RF03, RN04.
export function ConsultaForm({ id, animalId, data, veterinarioId }: Props) {
  const { data: consulta, isLoading, isError, error, refetch } = useConsulta(id);

  if (!id) {
    return (
      <Formulario
        valores={consultaFormVazio({ animalId, data, veterinarioId })}
        pacienteFixo={!!animalId}
      />
    );
  }
  if (isLoading) return <Carregando />;
  if (isError || !consulta)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;
  if (!podeAlterar(consulta))
    return <ErroCarregamento mensagem="Esta consulta não pode mais ser alterada." />;

  return <Formulario key={consulta.id} id={id} valores={consultaParaForm(consulta)} pacienteFixo />;
}

function Formulario({
  id,
  valores,
  pacienteFixo,
}: {
  id?: number;
  valores: Partial<ConsultaFormEntrada>;
  pacienteFixo: boolean;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const salvar = useSalvarConsulta(id);
  const veterinarios = useVeterinarios();

  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<ConsultaFormEntrada, unknown, ConsultaFormValores>({
    resolver: zodResolver(consultaSchema),
    defaultValues: valores,
  });

  const hora = watch('hora');
  const duracao = Number(watch('duracaoMinutos'));
  const hoje = agoraBrasilia().data;

  const enviar = handleSubmit((dados) =>
    salvar.mutate(formParaRequest(dados), {
      onSuccess: (salva) => {
        toast.success(id ? 'Consulta reagendada.' : 'Consulta agendada.');
        // Volta para a agenda do dia e do veterinário da consulta: mostra onde ela entrou.
        navigate({
          to: '/agenda',
          search: { data: partesBrasilia(salva.dataHora).data, veterinarioId: salva.veterinarioId },
        });
      },
      onError: (erro) => {
        // RN04: o conflito de horário aparece junto ao campo de horário.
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
        titulo={id ? 'Reagendar consulta' : 'Nova consulta'}
        subtitulo={
          id
            ? 'Altere data, horário, duração ou veterinário'
            : 'Agende um atendimento para um paciente'
        }
      />

      <form noValidate onSubmit={enviar} className="flex max-w-4xl flex-col gap-4">
        <Secao icone="🐾" titulo="Paciente">
          <Controller
            name="animalId"
            control={control}
            render={({ field }) => (
              <SeletorPaciente
                value={field.value}
                onChange={field.onChange}
                erro={errors.animalId?.message}
                bloqueado={pacienteFixo}
              />
            )}
          />
        </Secao>

        <Secao icone="🗓️" titulo="Horário">
          <div className="grid gap-4 md:grid-cols-4">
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
            <SelectField
              label="Tipo de atendimento"
              obrigatorio
              erro={errors.tipo?.message}
              wrapperClassName="md:col-span-2"
              {...register('tipo')}
            >
              {Object.entries(TIPO_CONSULTA_ROTULO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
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
            <SelectField
              label="Duração"
              erro={errors.duracaoMinutos?.message}
              {...register('duracaoMinutos')}
            >
              {DURACOES.map((d) => (
                <option key={d} value={d}>
                  {d < 60 ? `${d} min` : `${d / 60} h${d % 60 ? ` ${d % 60} min` : ''}`}
                  {d === DURACAO_PADRAO ? ' (padrão)' : ''}
                </option>
              ))}
            </SelectField>
            <div className="flex flex-col justify-end pb-3 text-sm">
              <span className="text-xs text-muted">Término previsto</span>
              <strong aria-live="polite">{hora ? somarMinutos(hora, duracao) : '—'}</strong>
            </div>
          </div>
        </Secao>

        <Secao icone="📝" titulo="Detalhes">
          <div className="grid gap-4">
            <InputText
              label="Motivo"
              placeholder="Ex.: vacina anual, vômito há 2 dias, retorno pós-cirúrgico"
              erro={errors.motivo?.message}
              {...register('motivo')}
            />
            <TextAreaField
              label="Observações"
              erro={errors.observacoes?.message}
              {...register('observacoes')}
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
            💾 {id ? 'Salvar novo horário' : 'Agendar consulta'}
          </Button>
        </div>
      </form>
    </main>
  );
}
