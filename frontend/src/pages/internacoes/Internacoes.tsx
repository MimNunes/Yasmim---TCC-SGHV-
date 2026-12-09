import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import axios from 'axios';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { tv } from 'tailwind-variants';
import { Button } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import { SeletorPaciente } from '../../components/SeletorPaciente';
import { Carregando, Dialogo, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  useAlterarSituacaoLeito,
  useCriarLeito,
  useInternacoes,
  useInternar,
  useLeitos,
} from '../../hooks/useInternacoes';
import {
  type Leito,
  STATUS_INTERNACAO,
  STATUS_INTERNACAO_ROTULO,
  type StatusInternacao,
} from '../../models/internacao';
import { type InternarForm, internarSchema, leitoSchema } from '../../schemas/internacao';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { formatarDataHora } from '../../utils/formatadores';

// Internações e leitos (RF05, RN10). Sem protótipo; versão mínima acordada (sem mapa visual, evolução
// diária ou transferência de leito).
export function Internacoes() {
  const { temPerfil } = useAuth();
  const veterinario = temPerfil('Veterinario');
  const administrador = temPerfil('Administrador');
  const leitos = useLeitos(administrador);
  const ativas = useInternacoes({ ativas: true });
  const [internando, setInternando] = useState(false);

  const livres = leitos.data?.filter((l) => l.ativo && !l.ocupado) ?? [];

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🏥"
        titulo="Internação"
        subtitulo="Leitos e pacientes internados"
        acoes={
          veterinario && <Button onClick={() => setInternando(true)}>+ Internar paciente</Button>
        }
      />

      <div className="flex max-w-5xl flex-col gap-4">
        <Secao icone="🛏️" titulo="Leitos">
          {leitos.isLoading && <Carregando />}
          {leitos.isError && <ErroCarregamento mensagem={mensagemDeErro(leitos.error)} />}
          {leitos.data?.length === 0 && (
            <p className="text-sm text-muted">
              Nenhum leito cadastrado.
              {administrador ? '' : ' Peça ao administrador para cadastrar.'}
            </p>
          )}
          {leitos.data && leitos.data.length > 0 && (
            <>
              <p role="status" className="mb-3 text-xs text-muted">
                {livres.length} de {leitos.data.filter((l) => l.ativo).length} leitos livres
              </p>
              <ul aria-label="Leitos" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {leitos.data.map((l) => (
                  <CartaoLeito key={l.id} leito={l} podeGerir={administrador} />
                ))}
              </ul>
            </>
          )}
          {administrador && <NovoLeito />}
        </Secao>

        <Secao icone="🩺" titulo="Internados agora">
          {ativas.isLoading && <Carregando />}
          {ativas.data?.length === 0 && (
            <p className="text-sm text-muted">Nenhum paciente internado.</p>
          )}
          {ativas.data && ativas.data.length > 0 && (
            <ul aria-label="Internados" className="divide-y divide-divider">
              {ativas.data.map((i) => (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span>
                    <Link
                      to="/internacoes/$id"
                      params={{ id: String(i.id) }}
                      className="font-medium hover:text-primary-dark hover:underline"
                    >
                      {i.animalNome}
                    </Link>
                    <span className="text-muted">
                      {' '}
                      · {i.leitoIdentificacao} · desde {formatarDataHora(i.dataEntrada)} ·{' '}
                      {i.veterinarioNome}
                    </span>
                  </span>
                  <BadgeStatusInternacao status={i.status} />
                </li>
              ))}
            </ul>
          )}
        </Secao>
      </div>

      <Dialogo aberto={internando} titulo="Internar paciente" onFechar={() => setInternando(false)}>
        <InternarFormulario leitosLivres={livres} onConcluir={() => setInternando(false)} />
      </Dialogo>
    </main>
  );
}

const statusVariants = tv({
  base: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
  variants: {
    status: {
      EmObservacao: 'bg-info-soft text-info',
      EmTratamento: 'bg-warning-soft text-warning',
      Estavel: 'bg-primary-soft text-primary-dark',
      Grave: 'bg-danger-soft text-danger',
    },
  },
});

export function BadgeStatusInternacao({ status }: { status: StatusInternacao }) {
  return <span className={statusVariants({ status })}>{STATUS_INTERNACAO_ROTULO[status]}</span>;
}

function CartaoLeito({ leito: l, podeGerir }: { leito: Leito; podeGerir: boolean }) {
  const alterar = useAlterarSituacaoLeito();
  return (
    <li
      aria-label={`Leito ${l.identificacao}`}
      className={`rounded-2xl border p-3 text-sm ${
        !l.ativo
          ? 'border-border bg-surface-muted text-placeholder'
          : l.ocupado
            ? 'border-warning/40 bg-warning-soft'
            : 'border-primary/40 bg-primary-soft'
      }`}
    >
      <p className="font-semibold">{l.identificacao}</p>
      {!l.ativo ? (
        <p className="text-xs">Fora de uso</p>
      ) : l.ocupado && l.internacaoId ? (
        <p className="text-xs">
          Ocupado:{' '}
          <Link
            to="/internacoes/$id"
            params={{ id: String(l.internacaoId) }}
            className="font-medium hover:underline"
          >
            {l.animalNome}
          </Link>
        </p>
      ) : (
        <p className="text-xs text-primary-dark">Livre</p>
      )}
      {podeGerir && !l.ocupado && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 h-7 px-0 text-xs"
          loading={alterar.isPending}
          onClick={() =>
            alterar.mutate(
              { id: l.id, ativo: !l.ativo },
              { onError: (erro) => toast.error(mensagemDeErro(erro)) },
            )
          }
        >
          {l.ativo ? 'Tirar de uso' : 'Voltar a usar'}
        </Button>
      )}
    </li>
  );
}

// Remonta o formulário a cada cadastro (key): volta limpo sem depender do reset().
function NovoLeito() {
  const [versao, setVersao] = useState(0);
  return <FormularioLeito key={versao} onCriado={() => setVersao((v) => v + 1)} />;
}

function FormularioLeito({ onCriado }: { onCriado: () => void }) {
  const criar = useCriarLeito();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<{ identificacao: string }>({
    resolver: zodResolver(leitoSchema),
    defaultValues: { identificacao: '' },
  });

  const enviar = handleSubmit(({ identificacao }) =>
    criar.mutate(identificacao, {
      onSuccess: (l) => {
        toast.success(`Leito ${l.identificacao} cadastrado.`);
        onCriado();
      },
      onError: (erro) => {
        if (axios.isAxiosError(erro) && erro.response?.status === 409)
          setError('identificacao', { type: 'server', message: mensagemDeErro(erro) });
        else if (!aplicarErrosDoServidor(erro, setError, ['identificacao']))
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-4 flex flex-wrap items-start gap-2">
      <InputText
        label="Novo leito"
        placeholder="Ex.: Canil 03"
        wrapperClassName="w-60"
        erro={errors.identificacao?.message}
        {...register('identificacao')}
      />
      <Button type="submit" variant="outline" className="mt-5" loading={criar.isPending}>
        Cadastrar leito
      </Button>
    </form>
  );
}

function InternarFormulario({
  leitosLivres,
  onConcluir,
}: {
  leitosLivres: Leito[];
  onConcluir: () => void;
}) {
  const internar = useInternar();
  const navigate = useNavigate();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<InternarForm>({
    resolver: zodResolver(internarSchema),
    defaultValues: { leitoId: '', motivo: '', status: 'EmObservacao' },
  });

  const enviar = handleSubmit((f) =>
    internar.mutate(
      {
        animalId: f.animalId,
        leitoId: Number(f.leitoId),
        motivo: f.motivo.trim(),
        status: f.status,
      },
      {
        onSuccess: (i) => {
          toast.success(`${i.animalNome} internado(a) no leito ${i.leitoIdentificacao}.`);
          onConcluir();
          navigate({ to: '/internacoes/$id', params: { id: String(i.id) } });
        },
        onError: (erro) => {
          // RN10: leito ocupado (409) aparece junto ao campo do leito.
          if (axios.isAxiosError(erro) && erro.response?.status === 409)
            setError('leitoId', { type: 'server', message: mensagemDeErro(erro) });
          else if (
            !aplicarErrosDoServidor(erro, setError, ['animalId', 'leitoId', 'motivo', 'status'])
          )
            toast.error(mensagemDeErro(erro));
        },
      },
    ),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-3">
      <Controller
        name="animalId"
        control={control}
        render={({ field }) => (
          <SeletorPaciente
            value={field.value}
            onChange={field.onChange}
            erro={errors.animalId?.message}
          />
        )}
      />
      <SelectField
        label="Leito"
        obrigatorio
        erro={errors.leitoId?.message}
        {...register('leitoId')}
      >
        <option value="">
          {leitosLivres.length ? 'Selecione um leito livre…' : 'Nenhum leito livre'}
        </option>
        {leitosLivres.map((l) => (
          <option key={l.id} value={l.id}>
            {l.identificacao}
          </option>
        ))}
      </SelectField>
      <SelectField label="Status" obrigatorio {...register('status')}>
        {STATUS_INTERNACAO.map((s) => (
          <option key={s} value={s}>
            {STATUS_INTERNACAO_ROTULO[s]}
          </option>
        ))}
      </SelectField>
      <TextAreaField
        label="Motivo da internação"
        obrigatorio
        rows={3}
        erro={errors.motivo?.message}
        {...register('motivo')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={internar.isPending}>
          Voltar
        </Button>
        <Button type="submit" loading={internar.isPending}>
          Internar
        </Button>
      </div>
    </form>
  );
}
