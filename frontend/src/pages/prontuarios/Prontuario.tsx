import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import axios from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, buttonVariants } from '../../components/Button';
import { ExamesPaciente } from '../../components/ExamesPaciente';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import { ReceituariosLista } from '../../components/ReceituariosLista';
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
  useAditarProntuario,
  useEncerrarProntuario,
  useProntuario,
  useSalvarProntuario,
} from '../../hooks/useProntuarios';
import { DURACOES, TIPO_CONSULTA_ROTULO } from '../../models/consulta';
import type { Prontuario as ProntuarioModelo, RegistroClinico } from '../../models/prontuario';
import {
  type AditamentoForm,
  aditamentoSchema,
  formParaRegistro,
  podeEncerrar,
  type RegistroClinicoForm,
  type RetornoForm,
  registroClinicoSchema,
  registroParaForm,
  retornoFormVazio,
  retornoSchema,
} from '../../schemas/prontuario';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import {
  agoraBrasilia,
  formatarDataHora,
  formatarPeso,
  formatarTelefone,
  idade,
  partesBrasilia,
} from '../../utils/formatadores';

// Prontuário eletrônico de um atendimento (RF04). Sem protótipo: segue o padrão visual dos cadastros.

const CAMPOS_REGISTRO = ['anamnese', 'diagnostico', 'evolucaoClinica', 'tratamento'] as const;

const ROTULOS: Record<(typeof CAMPOS_REGISTRO)[number], string> = {
  anamnese: 'Anamnese',
  diagnostico: 'Diagnóstico',
  evolucaoClinica: 'Evolução clínica',
  tratamento: 'Tratamento e conduta',
};

export function Prontuario({ id }: { id: number }) {
  const { data: p, isLoading, isError, error, refetch } = useProntuario(id);
  const { temPerfil } = useAuth();
  // RN07: só o veterinário registra; os demais funcionários consultam.
  const veterinario = temPerfil('Veterinario');

  if (isLoading) return <Carregando />;
  if (isError || !p)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🩺"
        titulo={`Prontuário — ${p.animalNome}`}
        subtitulo={`${TIPO_CONSULTA_ROTULO[p.tipoConsulta]} de ${formatarDataHora(p.consultaDataHora)} · ${p.veterinarioNome}${p.veterinarioCrmv ? ` (${p.veterinarioCrmv})` : ''}`}
        acoes={
          <Link
            to="/cadastros/pacientes/$id"
            params={{ id: String(p.animalId) }}
            className={buttonVariants({ variant: 'outline' })}
          >
            🐾 Ver paciente
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {p.encerrado || !veterinario ? (
            <RegistroLeitura prontuario={p} />
          ) : (
            <RegistroEditavel prontuario={p} />
          )}
          <ExamesDoAtendimento prontuario={p} podeSolicitar={veterinario && !p.encerrado} />
          <ReceituariosDoAtendimento prontuario={p} podeEmitir={veterinario && !p.encerrado} />
          {p.encerrado && <Aditamentos prontuario={p} podeAditar={veterinario} />}
        </div>
        <ResumoPaciente prontuario={p} />
      </div>
    </main>
  );
}

function BadgeSituacaoProntuario({ encerrado }: { encerrado: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        encerrado ? 'bg-surface-muted text-muted' : 'bg-info-soft text-info'
      }`}
    >
      {encerrado ? 'Encerrado' : 'Em atendimento'}
    </span>
  );
}

function RegistroEditavel({ prontuario: p }: { prontuario: ProntuarioModelo }) {
  const salvar = useSalvarProntuario(p.id);
  const [encerrando, setEncerrando] = useState<RegistroClinico>();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    getValues,
    formState: { errors, isDirty },
  } = useForm<RegistroClinicoForm>({
    resolver: zodResolver(registroClinicoSchema),
    defaultValues: registroParaForm(p),
  });

  const enviar = handleSubmit((form) =>
    salvar.mutate(formParaRegistro(form), {
      onSuccess: (salvo) => {
        reset(registroParaForm(salvo));
        toast.success('Registro salvo.');
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS_REGISTRO))
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  // RN09: valida no navegador antes de abrir a confirmação; o back-end confere de novo.
  const pedirEncerramento = handleSubmit(() => {
    const form = getValues();
    if (!podeEncerrar(form)) {
      const mensagem = 'Preencha o diagnóstico ou a evolução clínica para encerrar.';
      setError('diagnostico', { type: 'rn09', message: mensagem });
      setError('evolucaoClinica', { type: 'rn09', message: mensagem });
      toast.error(mensagem);
      return;
    }
    setEncerrando(formParaRegistro(form));
  });

  return (
    <Secao
      icone="📝"
      titulo="Registro clínico"
      acoes={<BadgeSituacaoProntuario encerrado={false} />}
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
        {p.motivoConsulta && (
          <p className="text-sm text-muted">
            Motivo da consulta: <span className="text-foreground">{p.motivoConsulta}</span>
          </p>
        )}
        {CAMPOS_REGISTRO.map((campo) => (
          <TextAreaField
            key={campo}
            label={ROTULOS[campo]}
            rows={campo === 'anamnese' ? 5 : 4}
            erro={errors[campo]?.message}
            {...register(campo)}
          />
        ))}
        <p className="text-xs text-muted">
          Para encerrar, o diagnóstico ou a evolução clínica é obrigatório (RN09). Depois de
          encerrado, o registro não pode mais ser alterado: correções viram aditamentos (RN08).
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="submit" variant="outline" loading={salvar.isPending} disabled={!isDirty}>
            Salvar
          </Button>
          <Button variant="secondary" onClick={pedirEncerramento} disabled={salvar.isPending}>
            Encerrar atendimento
          </Button>
        </div>
      </form>

      <Dialogo
        aberto={!!encerrando}
        titulo="Encerrar atendimento"
        onFechar={() => setEncerrando(undefined)}
      >
        {encerrando && (
          <EncerrarForm
            prontuario={p}
            registro={encerrando}
            onConcluir={() => setEncerrando(undefined)}
          />
        )}
      </Dialogo>
    </Secao>
  );
}

function EncerrarForm({
  prontuario: p,
  registro,
  onConcluir,
}: {
  prontuario: ProntuarioModelo;
  registro: RegistroClinico;
  onConcluir: () => void;
}) {
  const encerrar = useEncerrarProntuario(p.id);
  const hoje = agoraBrasilia().data;
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<RetornoForm>({
    resolver: zodResolver(retornoSchema),
    defaultValues: retornoFormVazio(),
  });
  const agendar = watch('agendar');

  const enviar = handleSubmit((f) =>
    encerrar.mutate(
      {
        ...registro,
        retorno: f.agendar
          ? {
              dataHora: `${f.data}T${f.hora}:00`,
              duracaoMinutos: Number(f.duracaoMinutos),
              motivo: f.motivo || null,
            }
          : null,
      },
      {
        onSuccess: (salvo) => {
          toast.success(
            salvo.retornoDataHora
              ? `Atendimento encerrado. Retorno agendado para ${formatarDataHora(salvo.retornoDataHora)}.`
              : 'Atendimento encerrado.',
          );
          onConcluir();
        },
        onError: (erro) => {
          // Conflito de agenda (RN04) no horário do retorno: mostra junto ao campo.
          if (axios.isAxiosError(erro) && erro.response?.status === 409 && f.agendar)
            setError('hora', { type: 'server', message: mensagemDeErro(erro) });
          else toast.error(mensagemDeErro(erro));
        },
      },
    ),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-4">
      <p className="text-sm text-muted">
        Depois de encerrado, o prontuário de <strong>{p.animalNome}</strong> não pode mais ser
        editado (RN08). A consulta passa a constar como realizada.
      </p>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary-dark" {...register('agendar')} />
        Agendar retorno (RN22)
      </label>

      {agendar && (
        <div className="grid grid-cols-2 gap-3">
          <InputText
            label="Data do retorno"
            type="date"
            min={hoje}
            obrigatorio
            erro={errors.data?.message}
            {...register('data')}
          />
          <InputText
            label="Horário"
            type="time"
            obrigatorio
            erro={errors.hora?.message}
            {...register('hora')}
          />
          <SelectField
            label="Duração"
            wrapperClassName="col-span-2"
            {...register('duracaoMinutos')}
          >
            {DURACOES.map((d) => (
              <option key={d} value={d}>
                {d < 60 ? `${d} min` : `${d / 60} h`}
              </option>
            ))}
          </SelectField>
          <InputText
            label="Motivo do retorno"
            wrapperClassName="col-span-2"
            placeholder="Ex.: reavaliação após o tratamento"
            erro={errors.motivo?.message}
            {...register('motivo')}
          />
          <p className="col-span-2 text-xs text-muted">
            O retorno entra na agenda de {p.veterinarioNome}.
          </p>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={encerrar.isPending}>
          Voltar
        </Button>
        <Button type="submit" variant="secondary" loading={encerrar.isPending}>
          Encerrar
        </Button>
      </div>
    </form>
  );
}

function RegistroLeitura({ prontuario: p }: { prontuario: ProntuarioModelo }) {
  return (
    <Secao
      icone="📝"
      titulo="Registro clínico"
      acoes={<BadgeSituacaoProntuario encerrado={p.encerrado} />}
    >
      <dl className="grid gap-4">
        {p.motivoConsulta && <Dado rotulo="Motivo da consulta">{p.motivoConsulta}</Dado>}
        {CAMPOS_REGISTRO.map((campo) => (
          <Dado key={campo} rotulo={ROTULOS[campo]}>
            {p[campo] && <span className="whitespace-pre-line">{p[campo]}</span>}
          </Dado>
        ))}
      </dl>
      <p className="mt-5 border-t border-divider pt-4 text-xs text-muted">
        Aberto em {formatarDataHora(p.dataAbertura)}
        {p.dataEncerramento && ` · encerrado em ${formatarDataHora(p.dataEncerramento)}`}
        {!p.encerrado && ' · em atendimento por um veterinário'}
      </p>
      {p.retornoDataHora && (
        <p className="mt-2 text-sm">
          Retorno agendado:{' '}
          <Link
            to="/agenda"
            search={{ data: partesBrasilia(p.retornoDataHora).data }}
            className="font-medium text-primary-dark hover:underline"
          >
            {formatarDataHora(p.retornoDataHora)}
          </Link>
        </p>
      )}
    </Secao>
  );
}

// RN08: correções e complementos de um prontuário encerrado, com o profissional responsável.
function Aditamentos({
  prontuario: p,
  podeAditar,
}: {
  prontuario: ProntuarioModelo;
  podeAditar: boolean;
}) {
  const aditar = useAditarProntuario(p.id);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AditamentoForm>({
    resolver: zodResolver(aditamentoSchema),
    defaultValues: { texto: '' },
  });

  const enviar = handleSubmit(({ texto }) =>
    aditar.mutate(texto, {
      onSuccess: () => {
        reset({ texto: '' });
        toast.success('Aditamento registrado.');
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, ['texto'])) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <Secao icone="🧾" titulo="Aditamentos">
      {p.aditamentos.length === 0 ? (
        <p className="text-sm text-muted">Nenhum aditamento registrado.</p>
      ) : (
        <ol aria-label="Aditamentos" className="flex flex-col gap-3">
          {p.aditamentos.map((a) => (
            <li key={a.id} className="rounded-xl bg-surface-muted p-3 text-sm">
              <p className="text-xs text-muted">
                {formatarDataHora(a.dataRegistro)} · {a.veterinarioNome}
              </p>
              <p className="mt-1 whitespace-pre-line">{a.texto}</p>
            </li>
          ))}
        </ol>
      )}

      {podeAditar && (
        <form noValidate onSubmit={enviar} className="mt-4 flex flex-col gap-3">
          <TextAreaField
            label="Novo aditamento"
            obrigatorio
            rows={3}
            erro={errors.texto?.message}
            {...register('texto')}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={aditar.isPending}>
              Registrar aditamento
            </Button>
          </div>
        </form>
      )}
    </Secao>
  );
}

// RF04 cita "exames realizados": exames solicitados durante este atendimento (RF15).
function ExamesDoAtendimento({
  prontuario: p,
  podeSolicitar,
}: {
  prontuario: ProntuarioModelo;
  podeSolicitar: boolean;
}) {
  return (
    <Secao
      icone="🔬"
      titulo="Exames"
      acoes={
        podeSolicitar && (
          <Link
            to="/exames/solicitar"
            search={{ animalId: p.animalId, prontuarioId: p.id }}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            + Solicitar exame
          </Link>
        )
      }
    >
      <ExamesPaciente prontuarioId={p.id} />
    </Secao>
  );
}

// RF04 cita "prescrições médicas": receituários emitidos neste atendimento (RF06).
function ReceituariosDoAtendimento({
  prontuario: p,
  podeEmitir,
}: {
  prontuario: ProntuarioModelo;
  podeEmitir: boolean;
}) {
  return (
    <Secao
      icone="📄"
      titulo="Receituários"
      acoes={
        podeEmitir && (
          <Link
            to="/receituarios/novo"
            search={{ prontuarioId: p.id }}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            + Emitir receituário
          </Link>
        )
      }
    >
      <ReceituariosLista prontuarioId={p.id} />
    </Secao>
  );
}

function ResumoPaciente({ prontuario: p }: { prontuario: ProntuarioModelo }) {
  return (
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
          <Dado rotulo="Responsável">
            <Link
              to="/cadastros/responsaveis/$id"
              params={{ id: String(p.tutorId) }}
              className="font-medium hover:text-primary-dark hover:underline"
            >
              {p.tutorNome}
            </Link>
          </Dado>
          <Dado rotulo="Telefone">{formatarTelefone(p.tutorTelefone)}</Dado>
        </dl>
      </Secao>
    </aside>
  );
}
