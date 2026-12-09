import { Link } from '@tanstack/react-router';
import { buttonVariants } from '../../components/Button';
import { TabelaVacinas } from '../../components/CarteiraVacinacao';
import { Carregando, Dado, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import {
  useHistoricoDoMeuAnimal,
  useMeuAnimal,
  useVacinasDoMeuAnimal,
} from '../../hooks/useAreaTutor';
import { SEXO_ROTULO } from '../../models/animal';
import { TIPO_CONSULTA_ROTULO } from '../../models/consulta';
import { mensagemDeErro } from '../../services/api';
import {
  formatarData,
  formatarDataDeInstante,
  formatarHora,
  formatarPeso,
  idade,
} from '../../utils/formatadores';

// Paciente na área do tutor: dados, carteira de vacinação e histórico de atendimentos encerrados.
export function AnimalTutor({ id }: { id: number }) {
  const { data: animal, isLoading, isError, error, refetch } = useMeuAnimal(id);
  const vacinas = useVacinasDoMeuAnimal(id);
  const historico = useHistoricoDoMeuAnimal(id);

  if (isLoading) return <Carregando />;
  if (isError || !animal)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🐾"
        titulo={animal.nome}
        subtitulo={[animal.especie, animal.raca].filter(Boolean).join(' · ')}
        acoes={
          <>
            <Link to="/minha-area" className={buttonVariants({ variant: 'outline' })}>
              ← Minha área
            </Link>
            <Link
              to="/minha-area/agendar"
              search={{ animalId: animal.id }}
              className={buttonVariants()}
            >
              + Agendar consulta
            </Link>
          </>
        }
      />

      <div className="flex max-w-4xl flex-col gap-4">
        <Secao icone="📄" titulo="Dados do paciente">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dado rotulo="Sexo">{SEXO_ROTULO[animal.sexo]}</Dado>
            <Dado rotulo="Nascimento">
              {formatarData(animal.dataNascimento)} ({idade(animal.dataNascimento)})
            </Dado>
            <Dado rotulo="Peso">{formatarPeso(animal.peso)}</Dado>
            <Dado rotulo="Microchip">{animal.microchip}</Dado>
            <div className="sm:col-span-2 lg:col-span-4">
              <Dado rotulo="Alergias">{animal.alergias}</Dado>
            </div>
          </dl>
        </Secao>

        <Secao icone="💉" titulo="Carteira de vacinação">
          {vacinas.isLoading && <p className="text-sm text-muted">Carregando…</p>}
          {vacinas.isError && (
            <p className="text-sm text-danger">{mensagemDeErro(vacinas.error)}</p>
          )}
          {vacinas.data?.length === 0 && (
            <p className="text-sm text-muted">Nenhuma vacina registrada.</p>
          )}
          {vacinas.data && vacinas.data.length > 0 && <TabelaVacinas vacinas={vacinas.data} />}
        </Secao>

        <Secao icone="📋" titulo="Histórico de atendimentos">
          {historico.isLoading && <p className="text-sm text-muted">Carregando…</p>}
          {historico.isError && (
            <p className="text-sm text-danger">{mensagemDeErro(historico.error)}</p>
          )}
          {historico.data?.length === 0 && (
            <p className="text-sm text-muted">Nenhum atendimento concluído.</p>
          )}
          {historico.data && historico.data.length > 0 && (
            <ol aria-label="Histórico de atendimentos" className="flex flex-col gap-3">
              {historico.data.map((h) => (
                <li key={h.prontuarioId} className="rounded-2xl border border-divider p-4">
                  <p className="font-medium">
                    {formatarDataDeInstante(h.dataHora)} — {TIPO_CONSULTA_ROTULO[h.tipo]}
                  </p>
                  <p className="text-xs text-muted">{h.veterinarioNome}</p>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Dado rotulo="Diagnóstico">{h.diagnostico}</Dado>
                    <Dado rotulo="Tratamento">{h.tratamento}</Dado>
                  </dl>
                  {h.retornoDataHora && (
                    <p className="mt-3 text-sm">
                      Retorno agendado: {formatarDataDeInstante(h.retornoDataHora)} às{' '}
                      {formatarHora(h.retornoDataHora)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Secao>
      </div>
    </main>
  );
}
