import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '../../components/Button';
import { CarteiraVacinacao } from '../../components/CarteiraVacinacao';
import { ExamesPaciente } from '../../components/ExamesPaciente';
import { HistoricoClinico } from '../../components/HistoricoClinico';
import { ReceituariosLista } from '../../components/ReceituariosLista';
import {
  BadgeSituacao,
  Carregando,
  ConfirmDialog,
  Dado,
  ErroCarregamento,
  PageHeader,
  Secao,
} from '../../components/ui';
import { useAlterarSituacaoAnimal, useAnimal } from '../../hooks/useAnimais';
import { useAuth } from '../../hooks/useAuth';
import { useConsultas } from '../../hooks/useConsultas';
import { SEXO_ROTULO } from '../../models/animal';
import { TIPO_CONSULTA_ROTULO } from '../../models/consulta';
import { mensagemDeErro } from '../../services/api';
import {
  agoraBrasilia,
  formatarData,
  formatarDataHora,
  formatarHora,
  formatarPeso,
  formatarTelefone,
  idade,
  partesBrasilia,
  somarDias,
} from '../../utils/formatadores';
import { BadgeStatusConsulta } from '../agenda/Agenda';

export function PacienteDetalhe({ id }: { id: number }) {
  const { data: animal, isLoading, isError, error, refetch } = useAnimal(id);
  const alterarSituacao = useAlterarSituacaoAnimal(id);
  const [confirmando, setConfirmando] = useState(false);
  const { temPerfil } = useAuth();

  if (isLoading) return <Carregando />;
  if (isError || !animal)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  const alternarSituacao = () =>
    alterarSituacao.mutate(!animal.ativo, {
      onSuccess: () => {
        toast.success(animal.ativo ? 'Paciente inativado.' : 'Paciente reativado.');
        setConfirmando(false);
      },
      onError: (erro) => toast.error(mensagemDeErro(erro)),
    });

  return (
    <>
      <PageHeader
        icone="🐾"
        titulo={animal.nome}
        subtitulo={`Cadastrado em ${formatarDataHora(animal.dataCriacao)}`}
        acoes={
          <>
            {animal.ativo && (
              <Link to="/agenda/nova" search={{ animalId: id }} className={buttonVariants()}>
                🗓️ Agendar consulta
              </Link>
            )}
            <Link
              to="/cadastros/pacientes/$id/editar"
              params={{ id: String(id) }}
              className={buttonVariants({ variant: 'outline' })}
            >
              ✏️ Editar
            </Link>
            <Button
              variant="outline"
              onClick={() => (animal.ativo ? setConfirmando(true) : alternarSituacao())}
            >
              {animal.ativo ? 'Inativar' : 'Reativar'}
            </Button>
          </>
        }
      />

      <div className="flex max-w-4xl flex-col gap-4">
        <Secao icone="🐾" titulo="Dados do paciente" acoes={<BadgeSituacao ativo={animal.ativo} />}>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dado rotulo="Espécie">{animal.especie}</Dado>
            <Dado rotulo="Raça">{animal.raca}</Dado>
            <Dado rotulo="Sexo">{SEXO_ROTULO[animal.sexo]}</Dado>
            <Dado rotulo="Nascimento">
              {formatarData(animal.dataNascimento)} ({idade(animal.dataNascimento)})
            </Dado>
            <Dado rotulo="Peso">{formatarPeso(animal.peso)}</Dado>
            <Dado rotulo="Microchip">{animal.microchip}</Dado>
          </dl>
        </Secao>

        <Secao icone="🩺" titulo="Informações clínicas">
          <dl className="grid gap-4">
            <Dado rotulo="Alergias">{animal.alergias}</Dado>
            <Dado rotulo="Observações clínicas">
              {animal.observacoesClinicas && (
                <span className="whitespace-pre-line">{animal.observacoesClinicas}</span>
              )}
            </Dado>
          </dl>
        </Secao>

        <Secao icone="👤" titulo="Responsável">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Dado rotulo="Nome">
              <Link
                to="/cadastros/responsaveis/$id"
                params={{ id: String(animal.tutorId) }}
                className="font-medium hover:text-primary-dark hover:underline"
              >
                {animal.tutorNome}
              </Link>
            </Dado>
            <Dado rotulo="Telefone">{formatarTelefone(animal.tutorTelefone)}</Dado>
          </dl>
        </Secao>

        <ProximasConsultas animalId={id} />

        <CarteiraVacinacao animalId={id} ativo={animal.ativo} />

        <Secao icone="📋" titulo="Histórico clínico">
          <HistoricoClinico animalId={id} />
        </Secao>

        <Secao
          icone="🔬"
          titulo="Exames"
          acoes={
            animal.ativo &&
            temPerfil('Veterinario') && (
              <Link
                to="/exames/solicitar"
                search={{ animalId: id }}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                + Solicitar exame
              </Link>
            )
          }
        >
          <ExamesPaciente animalId={id} />
        </Secao>

        {/* Receituários são emitidos no prontuário do atendimento (RF06). */}
        <Secao icone="📄" titulo="Receituários">
          <ReceituariosLista animalId={id} />
        </Secao>
      </div>

      <ConfirmDialog
        aberto={confirmando}
        titulo="Inativar paciente?"
        mensagem={
          <>
            <strong>{animal.nome}</strong> deixará de aparecer nas buscas. O histórico é preservado
            e o cadastro pode ser reativado depois.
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

// Consultas do paciente nas próximas 6 semanas (limite do período da API).
function ProximasConsultas({ animalId }: { animalId: number }) {
  const hoje = agoraBrasilia().data;
  const { data: consultas, isLoading } = useConsultas({
    inicio: `${hoje}T00:00:00`,
    fim: `${somarDias(hoje, 42)}T00:00:00`,
    animalId,
  });

  return (
    <Secao icone="🗓️" titulo="Próximas consultas">
      {isLoading && <p className="text-sm text-muted">Carregando…</p>}
      {consultas?.length === 0 && <p className="text-sm text-muted">Nenhuma consulta agendada.</p>}
      {consultas && consultas.length > 0 && (
        <ul className="divide-y divide-divider">
          {consultas.map((c) => {
            const { data } = partesBrasilia(c.dataHora);
            return (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span>
                  <Link
                    to="/agenda"
                    search={{ data }}
                    className="font-medium hover:text-primary-dark hover:underline"
                  >
                    {formatarData(data)} às {formatarHora(c.dataHora)}
                  </Link>
                  <span className="text-muted">
                    {' '}
                    · {TIPO_CONSULTA_ROTULO[c.tipo]} com {c.veterinarioNome}
                  </span>
                </span>
                <BadgeStatusConsulta status={c.status} />
              </li>
            );
          })}
        </ul>
      )}
    </Secao>
  );
}
