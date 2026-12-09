import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { SelectField, TextAreaField } from '../../components/InputText';
import {
  Carregando,
  Dado,
  Dialogo,
  ErroCarregamento,
  PageHeader,
  Secao,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useAlterarStatusInternacao, useDarAlta, useInternacao } from '../../hooks/useInternacoes';
import {
  type Internacao,
  STATUS_INTERNACAO,
  STATUS_INTERNACAO_ROTULO,
  type StatusInternacao,
} from '../../models/internacao';
import { altaSchema } from '../../schemas/internacao';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { formatarDataHora, formatarTelefone } from '../../utils/formatadores';
import { BadgeStatusInternacao } from './Internacoes';

// Internação de um paciente (RF05): status do tratamento e alta médica (RN11).
export function InternacaoDetalhe({ id }: { id: number }) {
  const { data: i, isLoading, isError, error, refetch } = useInternacao(id);
  const { temPerfil } = useAuth();
  const veterinario = temPerfil('Veterinario');
  const [dandoAlta, setDandoAlta] = useState(false);

  if (isLoading) return <Carregando />;
  if (isError || !i)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🏥"
        titulo={`Internação — ${i.animalNome}`}
        subtitulo={`Leito ${i.leitoIdentificacao} · desde ${formatarDataHora(i.dataEntrada)}`}
        acoes={
          <>
            <Link
              to="/internacoes"
              className="self-center text-sm font-medium text-primary-dark hover:underline"
            >
              ← Internação
            </Link>
            {i.ativa && veterinario && <Button onClick={() => setDandoAlta(true)}>Dar alta</Button>}
          </>
        }
      />

      <div className="flex max-w-4xl flex-col gap-4">
        {i.animalAlergias && (
          <div role="note" className="rounded-2xl bg-danger-soft p-4 text-sm text-danger">
            <p className="font-semibold">⚠️ Alergias</p>
            <p className="mt-1 whitespace-pre-line">{i.animalAlergias}</p>
          </div>
        )}

        <Secao
          icone="🩺"
          titulo="Internação"
          acoes={
            i.ativa ? (
              <BadgeStatusInternacao status={i.status} />
            ) : (
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted">
                Alta
              </span>
            )
          }
        >
          <dl className="grid gap-4 sm:grid-cols-2">
            <Dado rotulo="Paciente">
              <Link
                to="/cadastros/pacientes/$id"
                params={{ id: String(i.animalId) }}
                className="font-medium hover:text-primary-dark hover:underline"
              >
                {i.animalNome}
              </Link>{' '}
              · {i.animalEspecie}
            </Dado>
            <Dado rotulo="Responsável">
              {i.tutorNome} · {formatarTelefone(i.tutorTelefone)}
            </Dado>
            <Dado rotulo="Leito">{i.leitoIdentificacao}</Dado>
            <Dado rotulo="Veterinário responsável">{i.veterinarioNome}</Dado>
            <Dado rotulo="Entrada">{formatarDataHora(i.dataEntrada)}</Dado>
            <Dado rotulo="Motivo">
              <span className="whitespace-pre-line">{i.motivo}</span>
            </Dado>
          </dl>
          {i.ativa && veterinario && <AlterarStatus internacao={i} />}
        </Secao>

        {!i.ativa && (
          <Secao icone="✅" titulo="Alta médica">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dado rotulo="Data de saída">{i.dataSaida && formatarDataHora(i.dataSaida)}</Dado>
              <Dado rotulo="Veterinário">
                {i.veterinarioAltaNome}
                {i.veterinarioAltaCrmv && ` (${i.veterinarioAltaCrmv})`}
              </Dado>
              <div className="sm:col-span-2">
                <Dado rotulo="Resumo da alta">
                  <span className="whitespace-pre-line">{i.resumoAlta}</span>
                </Dado>
              </div>
            </dl>
          </Secao>
        )}
      </div>

      <Dialogo aberto={dandoAlta} titulo="Alta médica" onFechar={() => setDandoAlta(false)}>
        <AltaFormulario internacao={i} onConcluir={() => setDandoAlta(false)} />
      </Dialogo>
    </main>
  );
}

function AlterarStatus({ internacao: i }: { internacao: Internacao }) {
  const alterar = useAlterarStatusInternacao(i.id);
  return (
    <div className="mt-4 max-w-xs">
      <SelectField
        label="Status do tratamento"
        value={i.status}
        disabled={alterar.isPending}
        onChange={(e) =>
          alterar.mutate(e.target.value as StatusInternacao, {
            onSuccess: (salvo) =>
              toast.success(`Status: ${STATUS_INTERNACAO_ROTULO[salvo.status]}.`),
            onError: (erro) => toast.error(mensagemDeErro(erro)),
          })
        }
      >
        {STATUS_INTERNACAO.map((s) => (
          <option key={s} value={s}>
            {STATUS_INTERNACAO_ROTULO[s]}
          </option>
        ))}
      </SelectField>
    </div>
  );
}

function AltaFormulario({
  internacao: i,
  onConcluir,
}: {
  internacao: Internacao;
  onConcluir: () => void;
}) {
  const alta = useDarAlta(i.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<{ resumoAlta: string }>({
    resolver: zodResolver(altaSchema),
    defaultValues: { resumoAlta: '' },
  });

  const enviar = handleSubmit(({ resumoAlta }) =>
    alta.mutate(resumoAlta, {
      onSuccess: () => {
        toast.success(`Alta registrada. O leito ${i.leitoIdentificacao} está livre.`);
        onConcluir();
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, ['resumoAlta']))
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-3">
      <p className="text-sm text-muted">
        A alta fica registrada com o seu nome e a data de agora (RN11), e o leito{' '}
        {i.leitoIdentificacao} é liberado.
      </p>
      <TextAreaField
        label="Resumo da alta"
        obrigatorio
        rows={4}
        placeholder="Condição de saída, medicação e orientações"
        erro={errors.resumoAlta?.message}
        {...register('resumoAlta')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={alta.isPending}>
          Voltar
        </Button>
        <Button type="submit" loading={alta.isPending}>
          Registrar alta
        </Button>
      </div>
    </form>
  );
}
