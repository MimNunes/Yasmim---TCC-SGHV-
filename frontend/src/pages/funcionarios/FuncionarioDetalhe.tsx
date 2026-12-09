import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button, buttonVariants } from '../../components/Button';
import { InputText } from '../../components/InputText';
import {
  BadgeSituacao,
  Carregando,
  ConfirmDialog,
  Dado,
  Dialogo,
  ErroCarregamento,
  PageHeader,
  Secao,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  useAlterarSituacaoFuncionario,
  useFuncionario,
  useRedefinirSenha,
} from '../../hooks/useFuncionarios';
import {
  MODULOS_DO_PERFIL,
  PERFIL_ROTULO,
  SEXO_PESSOA_ROTULO,
  TIPO_CONTRATO_ROTULO,
} from '../../models/funcionario';
import { senhaSchema } from '../../schemas/funcionario';
import { mensagemDeErro } from '../../services/api';
import {
  formatarCep,
  formatarCpf,
  formatarData,
  formatarDataHora,
  formatarTelefone,
} from '../../utils/formatadores';

export function FuncionarioDetalhe({ id }: { id: number }) {
  const { usuario } = useAuth();
  const { data: f, isLoading, isError, error, refetch } = useFuncionario(id);
  const alterarSituacao = useAlterarSituacaoFuncionario(id);
  const [confirmando, setConfirmando] = useState(false);
  const [redefinindo, setRedefinindo] = useState(false);

  if (isLoading) return <Carregando />;
  if (isError || !f)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  // O próprio administrador não se inativa (o back-end também bloqueia).
  const ehVoce = usuario?.id === f.usuarioId;

  const alternarSituacao = () =>
    alterarSituacao.mutate(!f.ativo, {
      onSuccess: () => {
        toast.success(f.ativo ? 'Funcionário inativado.' : 'Funcionário reativado.');
        setConfirmando(false);
      },
      onError: (erro) => toast.error(mensagemDeErro(erro)),
    });

  return (
    <>
      <PageHeader
        icone="🪪"
        titulo={ehVoce ? `${f.nome} (você)` : f.nome}
        subtitulo={`${f.cargo} · Cadastrado em ${formatarDataHora(f.dataCriacao)}`}
        acoes={
          <>
            <Link
              to="/cadastros/funcionarios/$id/editar"
              params={{ id: String(id) }}
              className={buttonVariants({ variant: 'outline' })}
            >
              ✏️ Editar
            </Link>
            <Button variant="outline" onClick={() => setRedefinindo(true)}>
              🔑 Redefinir senha
            </Button>
            {!ehVoce && (
              <Button
                variant="outline"
                onClick={() => (f.ativo ? setConfirmando(true) : alternarSituacao())}
              >
                {f.ativo ? 'Inativar' : 'Reativar'}
              </Button>
            )}
          </>
        }
      />

      <div className="flex max-w-5xl flex-col gap-4">
        <Secao icone="👤" titulo="Dados pessoais" acoes={<BadgeSituacao ativo={f.ativo} />}>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dado rotulo="CPF">{formatarCpf(f.cpf)}</Dado>
            <Dado rotulo="RG">{f.rg}</Dado>
            <Dado rotulo="Data de nascimento">
              {f.dataNascimento && formatarData(f.dataNascimento)}
            </Dado>
            <Dado rotulo="Sexo">{f.sexo && SEXO_PESSOA_ROTULO[f.sexo]}</Dado>
          </dl>
        </Secao>

        <Secao icone="🪪" titulo="Dados profissionais">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dado rotulo="Cargo">{f.cargo}</Dado>
            <Dado rotulo="Departamento">{f.departamento}</Dado>
            <Dado rotulo="Tipo de contrato">
              {f.tipoContrato && TIPO_CONTRATO_ROTULO[f.tipoContrato]}
            </Dado>
            <Dado rotulo="Data de admissão">{formatarData(f.dataAdmissao)}</Dado>
            <Dado rotulo="CRMV">{f.crmv}</Dado>
            <Dado rotulo="Especialidade">{f.especialidade}</Dado>
            <Dado rotulo="Atende cirurgias">{f.atendeCirurgia ? 'Sim' : 'Não'}</Dado>
            <Dado rotulo="Carga horária">{f.cargaHoraria && `${f.cargaHoraria} h/semana`}</Dado>
            <Dado rotulo="Salário">
              {f.salario?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </Dado>
          </dl>
        </Secao>

        <Secao icone="🔐" titulo={`Perfil de acesso: ${PERFIL_ROTULO[f.perfil]}`}>
          <div className="flex flex-wrap gap-2">
            {MODULOS_DO_PERFIL[f.perfil].map((m) => (
              <span
                key={m}
                className="rounded-full bg-primary-soft px-3 py-1 text-xs text-primary-dark"
              >
                {m}
              </span>
            ))}
          </div>
        </Secao>

        <Secao icone="📞" titulo="Contato & endereço">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dado rotulo="Telefone">{formatarTelefone(f.telefone)}</Dado>
            <Dado rotulo="E-mail (login)">{f.email}</Dado>
            <Dado rotulo="CEP">{formatarCep(f.cep)}</Dado>
            <Dado rotulo="Cidade/UF">{[f.cidade, f.uf].filter(Boolean).join('/')}</Dado>
          </dl>
        </Secao>
      </div>

      <ConfirmDialog
        aberto={confirmando}
        titulo="Inativar funcionário?"
        mensagem={
          <>
            <strong>{f.nome}</strong> perderá o acesso ao sistema imediatamente. Os registros já
            feitos são preservados e o cadastro pode ser reativado depois (RN19).
          </>
        }
        textoConfirmar="Inativar"
        carregando={alterarSituacao.isPending}
        onConfirmar={alternarSituacao}
        onCancelar={() => setConfirmando(false)}
      />

      <Dialogo aberto={redefinindo} titulo="Redefinir senha" onFechar={() => setRedefinindo(false)}>
        <RedefinirSenhaForm id={id} nome={f.nome} onConcluir={() => setRedefinindo(false)} />
      </Dialogo>
    </>
  );
}

const redefinirSchema = z
  .object({ novaSenha: senhaSchema, confirmacao: z.string() })
  .refine((v) => v.novaSenha === v.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não conferem.',
  });

function RedefinirSenhaForm({
  id,
  nome,
  onConcluir,
}: {
  id: number;
  nome: string;
  onConcluir: () => void;
}) {
  const redefinir = useRedefinirSenha(id);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof redefinirSchema>>({ resolver: zodResolver(redefinirSchema) });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ novaSenha }) =>
        redefinir.mutate(novaSenha, {
          onSuccess: () => {
            toast.success('Senha redefinida. As sessões abertas foram encerradas.');
            onConcluir();
          },
          onError: (erro) => toast.error(mensagemDeErro(erro)),
        }),
      )}
      className="mt-3 flex flex-col gap-4"
    >
      <p className="text-sm text-muted">
        Defina uma nova senha para <strong>{nome}</strong>. As sessões abertas desse usuário serão
        encerradas.
      </p>
      <InputText
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        erro={errors.novaSenha?.message}
        {...register('novaSenha')}
      />
      <InputText
        label="Confirmar nova senha"
        type="password"
        autoComplete="new-password"
        erro={errors.confirmacao?.message}
        {...register('confirmacao')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={redefinir.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={redefinir.isPending}>
          Redefinir
        </Button>
      </div>
    </form>
  );
}
