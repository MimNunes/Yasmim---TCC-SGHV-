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
  useAlterarSituacaoTutor,
  useAnonimizarTutor,
  useDefinirAcessoTutor,
  useTutor,
} from '../../hooks/useTutores';
import { SEXO_ROTULO } from '../../models/animal';
import type { Tutor } from '../../models/tutor';
import { senhaSchema } from '../../schemas/funcionario';
import { mensagemDeErro } from '../../services/api';
import { tutoresService } from '../../services/tutores';
import { baixarJson } from '../../utils/baixarArquivo';
import {
  formatarCep,
  formatarCpf,
  formatarDataHora,
  formatarTelefone,
  idade,
} from '../../utils/formatadores';

export function ResponsavelDetalhe({ id }: { id: number }) {
  const { data: tutor, isLoading, isError, error, refetch } = useTutor(id);
  const alterarSituacao = useAlterarSituacaoTutor(id);
  const { temPerfil } = useAuth();
  const [confirmando, setConfirmando] = useState(false);

  if (isLoading) return <Carregando />;
  if (isError || !tutor)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  const alternarSituacao = () =>
    alterarSituacao.mutate(!tutor.ativo, {
      onSuccess: () => {
        toast.success(tutor.ativo ? 'Responsável inativado.' : 'Responsável reativado.');
        setConfirmando(false);
      },
      onError: (erro) => toast.error(mensagemDeErro(erro)),
    });

  // LGPD: cadastro anonimizado não identifica mais o titular e não pode ser editado nem reativado.
  const anonimizado = !!tutor.dataAnonimizacao;

  const endereco = [
    [tutor.logradouro, tutor.numero].filter(Boolean).join(', '),
    tutor.complemento,
    tutor.bairro,
    [tutor.cidade, tutor.uf].filter(Boolean).join('/'),
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <>
      <PageHeader
        icone="👤"
        titulo={tutor.nome}
        subtitulo={
          anonimizado && tutor.dataAnonimizacao
            ? `Dados pessoais anonimizados em ${formatarDataHora(tutor.dataAnonimizacao)}`
            : `Cadastrado em ${formatarDataHora(tutor.dataCriacao)}`
        }
        acoes={
          !anonimizado && (
            <>
              <Link
                to="/cadastros/responsaveis/$id/editar"
                params={{ id: String(id) }}
                className={buttonVariants({ variant: 'outline' })}
              >
                ✏️ Editar
              </Link>
              <Button
                variant="outline"
                onClick={() => (tutor.ativo ? setConfirmando(true) : alternarSituacao())}
              >
                {tutor.ativo ? 'Inativar' : 'Reativar'}
              </Button>
            </>
          )
        }
      />

      <div className="flex max-w-4xl flex-col gap-4">
        <Secao icone="👤" titulo="Dados pessoais" acoes={<BadgeSituacao ativo={tutor.ativo} />}>
          {anonimizado ? (
            <p className="text-sm text-muted">
              Nome, CPF, telefone, e-mail e endereço foram apagados a pedido do titular (LGPD). O
              histórico clínico e financeiro dos pacientes foi conservado sem identificá-lo.
            </p>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Dado rotulo="CPF">{formatarCpf(tutor.cpf)}</Dado>
              <Dado rotulo="Telefone">{formatarTelefone(tutor.telefone)}</Dado>
              <Dado rotulo="E-mail">{tutor.email}</Dado>
              <Dado rotulo="CEP">{formatarCep(tutor.cep)}</Dado>
              <div className="sm:col-span-2 lg:col-span-4">
                <Dado rotulo="Endereço">{endereco}</Dado>
              </div>
            </dl>
          )}
        </Secao>

        <Secao
          icone="🐾"
          titulo={`Pacientes (${tutor.animais.length})`}
          acoes={
            tutor.ativo && (
              <Link
                to="/cadastros/pacientes/novo"
                search={{ tutorId: tutor.id }}
                className={buttonVariants({ size: 'sm' })}
              >
                + Novo paciente
              </Link>
            )
          }
        >
          {tutor.animais.length === 0 ? (
            <p className="text-sm text-muted">Nenhum paciente vinculado a este responsável.</p>
          ) : (
            <ul className="divide-y divide-divider">
              {tutor.animais.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <Link
                      to="/cadastros/pacientes/$id"
                      params={{ id: String(a.id) }}
                      className="font-medium hover:text-primary-dark hover:underline"
                    >
                      {a.nome}
                    </Link>
                    <p className="text-xs text-muted">
                      {[a.especie, a.raca, SEXO_ROTULO[a.sexo], idade(a.dataNascimento)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <BadgeSituacao ativo={a.ativo} />
                </li>
              ))}
            </ul>
          )}
        </Secao>
        {!anonimizado && temPerfil('Administrador', 'Atendente') && (
          <AcessoAreaTutor tutor={tutor} />
        )}
        {temPerfil('Administrador') && <DireitosDoTitular tutor={tutor} />}
      </div>

      <ConfirmDialog
        aberto={confirmando}
        titulo="Inativar responsável?"
        mensagem={
          <>
            <strong>{tutor.nome}</strong> deixará de aparecer nas buscas e não poderá receber novos
            pacientes. O histórico é preservado e o cadastro pode ser reativado depois.
          </>
        }
        textoConfirmar="Inativar"
        carregando={alterarSituacao.isPending}
        onConfirmar={alternarSituacao}
        onCancelar={() => setConfirmando(false)}
      />
    </>
  );
}

// Área do tutor: o atendente cria o login do responsável (o e-mail do cadastro) com uma senha inicial,
// informada pessoalmente (sem envio de e-mail, RF12). Com o acesso criado, a mesma ação redefine a senha.
function AcessoAreaTutor({ tutor }: { tutor: Tutor }) {
  const [definindo, setDefinindo] = useState(false);
  const podeCriar = tutor.ativo && !!tutor.email;

  return (
    <Secao
      icone="🔑"
      titulo="Acesso à área do tutor"
      acoes={
        podeCriar && (
          <Button variant="outline" size="sm" onClick={() => setDefinindo(true)}>
            {tutor.possuiAcesso ? 'Redefinir senha' : 'Criar acesso'}
          </Button>
        )
      }
    >
      <p className="text-sm text-muted">
        {tutor.possuiAcesso ? (
          <>
            Acesso criado. O responsável entra com o e-mail <strong>{tutor.email}</strong> e vê os
            próprios pacientes, consultas, histórico e vacinas.
          </>
        ) : !tutor.ativo ? (
          'Responsável inativo: reative o cadastro para criar o acesso.'
        ) : !tutor.email ? (
          'Cadastre o e-mail do responsável para criar o acesso: ele é o login da área do tutor.'
        ) : (
          'Sem acesso. Crie um acesso para que o responsável acompanhe os pacientes e agende consultas.'
        )}
      </p>

      <Dialogo
        aberto={definindo}
        titulo={
          tutor.possuiAcesso ? 'Redefinir senha do responsável' : 'Criar acesso do responsável'
        }
        onFechar={() => setDefinindo(false)}
      >
        <AcessoForm tutor={tutor} onConcluir={() => setDefinindo(false)} />
      </Dialogo>
    </Secao>
  );
}

const acessoSchema = z
  .object({ senha: senhaSchema, confirmacao: z.string() })
  .refine((v) => v.senha === v.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não conferem.',
  });

function AcessoForm({ tutor, onConcluir }: { tutor: Tutor; onConcluir: () => void }) {
  const definir = useDefinirAcessoTutor(tutor.id);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof acessoSchema>>({ resolver: zodResolver(acessoSchema) });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ senha }) =>
        definir.mutate(senha, {
          onSuccess: () => {
            toast.success(
              tutor.possuiAcesso
                ? 'Senha redefinida. As sessões abertas foram encerradas.'
                : 'Acesso criado. Informe a senha ao responsável.',
            );
            onConcluir();
          },
          onError: (erro) => toast.error(mensagemDeErro(erro)),
        }),
      )}
      className="mt-3 flex flex-col gap-4"
    >
      <p className="text-sm text-muted">
        Login: <strong>{tutor.email}</strong>.{' '}
        {tutor.possuiAcesso
          ? 'As sessões abertas do responsável serão encerradas.'
          : 'Defina a senha inicial e informe-a ao responsável.'}
      </p>
      <InputText
        label="Senha"
        type="password"
        autoComplete="new-password"
        erro={errors.senha?.message}
        {...register('senha')}
      />
      <InputText
        label="Confirmar senha"
        type="password"
        autoComplete="new-password"
        erro={errors.confirmacao?.message}
        {...register('confirmacao')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={definir.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={definir.isPending}>
          {tutor.possuiAcesso ? 'Redefinir' : 'Criar acesso'}
        </Button>
      </div>
    </form>
  );
}

// LGPD, art. 18: cópia dos dados (acesso e portabilidade) e eliminação por anonimização. Só o administrador,
// que atende os pedidos feitos na recepção; o tutor com acesso baixa a própria cópia em "Minha área".
function DireitosDoTitular({ tutor }: { tutor: Tutor }) {
  const anonimizar = useAnonimizarTutor(tutor.id);
  const [exportando, setExportando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const anonimizado = !!tutor.dataAnonimizacao;

  const exportar = async () => {
    setExportando(true);
    try {
      baixarJson(
        `dados-responsavel-${tutor.id}.json`,
        await tutoresService.exportarDados(tutor.id),
      );
      toast.success('Cópia dos dados gerada.');
    } catch (erro) {
      toast.error(mensagemDeErro(erro));
    } finally {
      setExportando(false);
    }
  };

  return (
    <Secao
      icone="🛡️"
      titulo="Dados pessoais (LGPD)"
      acoes={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportar} loading={exportando}>
            Exportar dados
          </Button>
          {!anonimizado && (
            <Button variant="outline" size="sm" onClick={() => setConfirmando(true)}>
              Anonimizar
            </Button>
          )}
        </div>
      }
    >
      <p className="text-sm text-muted">
        Atenda aos pedidos do titular: a exportação gera a cópia dos dados (cadastro, pacientes,
        vacinas, atendimentos, consultas e cobranças) em arquivo JSON; a anonimização apaga nome,
        CPF, contato, endereço e acesso, conservando o histórico clínico e financeiro (LGPD, art.
        16, I).
      </p>

      <ConfirmDialog
        aberto={confirmando}
        titulo="Anonimizar os dados do responsável?"
        mensagem={
          <>
            Nome, CPF, telefone, e-mail, endereço e acesso de <strong>{tutor.nome}</strong> serão
            apagados, e o cadastro e os pacientes ficarão inativos. O histórico clínico e financeiro
            é conservado, sem identificar o titular. <strong>Não é possível desfazer.</strong>
          </>
        }
        textoConfirmar="Anonimizar"
        carregando={anonimizar.isPending}
        onConfirmar={() =>
          anonimizar.mutate(undefined, {
            onSuccess: () => {
              toast.success('Dados pessoais anonimizados.');
              setConfirmando(false);
            },
            onError: (erro) => {
              toast.error(mensagemDeErro(erro));
              setConfirmando(false);
            },
          })
        }
        onCancelar={() => setConfirmando(false)}
      />
    </Secao>
  );
}
