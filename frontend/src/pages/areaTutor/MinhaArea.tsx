import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '../../components/Button';
import { TextAreaField } from '../../components/InputText';
import { Carregando, Dialogo, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useCancelarComoTutor, useMeuCadastro, useMinhasConsultas } from '../../hooks/useAreaTutor';
import { SEXO_ROTULO } from '../../models/animal';
import {
  type Consulta,
  podeAlterar,
  podeCancelar,
  STATUS_CONSULTA_ROTULO,
  TIPO_CONSULTA_ROTULO,
} from '../../models/consulta';
import { mensagemDeErro } from '../../services/api';
import { areaTutorService } from '../../services/areaTutor';
import { baixarJson } from '../../utils/baixarArquivo';
import { formatarDataDeInstante, formatarHora, idade } from '../../utils/formatadores';

// Quantas consultas passadas a tela mostra (as mais recentes).
const CONSULTAS_ANTERIORES = 10;

// Área do tutor (objetivo específico 3): pacientes do responsável e as consultas deles.
export function MinhaArea() {
  const cadastro = useMeuCadastro();
  const consultas = useMinhasConsultas();
  const [cancelando, setCancelando] = useState<Consulta>();

  if (cadastro.isLoading) return <Carregando />;
  if (cadastro.isError || !cadastro.data)
    return (
      <ErroCarregamento
        mensagem={mensagemDeErro(cadastro.error)}
        onTentarNovamente={cadastro.refetch}
      />
    );

  const tutor = cadastro.data;
  const agora = Date.now();
  const lista = consultas.data ?? [];
  // A API devolve da mais recente para a mais antiga; as próximas aparecem da mais próxima em diante.
  const proximas = lista
    .filter((c) => podeAlterar(c) && new Date(c.fim).getTime() >= agora)
    .reverse();
  const anteriores = lista.filter((c) => !proximas.includes(c)).slice(0, CONSULTAS_ANTERIORES);

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🏠"
        titulo={`Olá, ${tutor.nome.split(' ')[0]}`}
        subtitulo="Acompanhe seus pacientes e as consultas agendadas"
        acoes={
          tutor.animais.length > 0 && (
            <Link to="/minha-area/agendar" className={buttonVariants()}>
              + Agendar consulta
            </Link>
          )
        }
      />

      <div className="flex max-w-4xl flex-col gap-4">
        <Secao icone="🐾" titulo={`Meus pacientes (${tutor.animais.length})`}>
          {tutor.animais.length === 0 ? (
            <p className="text-sm text-muted">
              Nenhum paciente cadastrado. O cadastro é feito pela recepção do hospital.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {tutor.animais.map((a) => (
                <li key={a.id}>
                  <Link
                    to="/minha-area/animais/$id"
                    params={{ id: String(a.id) }}
                    className="block rounded-2xl border border-divider p-4 hover:border-primary hover:bg-surface-muted"
                  >
                    <span className="font-semibold">{a.nome}</span>
                    <span className="block text-xs text-muted">
                      {[a.especie, a.raca, SEXO_ROTULO[a.sexo], idade(a.dataNascimento)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <span className="mt-2 block text-xs font-semibold text-primary-dark">
                      Ver histórico e vacinas →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Secao>

        <Secao icone="🗓️" titulo="Próximas consultas">
          {consultas.isLoading && <p className="text-sm text-muted">Carregando…</p>}
          {consultas.isError && (
            <p className="text-sm text-danger">{mensagemDeErro(consultas.error)}</p>
          )}
          {consultas.data && proximas.length === 0 && (
            <p className="text-sm text-muted">Nenhuma consulta agendada.</p>
          )}
          {proximas.length > 0 && (
            <ul className="divide-y divide-divider">
              {proximas.map((c) => (
                <LinhaConsulta key={c.id} consulta={c}>
                  {podeCancelar(c, agora) ? (
                    <Button variant="outline" size="sm" onClick={() => setCancelando(c)}>
                      Cancelar
                    </Button>
                  ) : (
                    // RN05: com menos de 2 h, só pela recepção.
                    <span className="text-xs text-muted">
                      Cancelamento só com 2 h de antecedência
                    </span>
                  )}
                </LinhaConsulta>
              ))}
            </ul>
          )}
        </Secao>

        {anteriores.length > 0 && (
          <Secao icone="📋" titulo="Consultas anteriores">
            <ul className="divide-y divide-divider">
              {anteriores.map((c) => (
                <LinhaConsulta key={c.id} consulta={c}>
                  <span className="text-xs font-medium text-muted">
                    {STATUS_CONSULTA_ROTULO[c.status]}
                  </span>
                </LinhaConsulta>
              ))}
            </ul>
          </Secao>
        )}

        <MeusDados />
      </div>

      <Dialogo
        aberto={!!cancelando}
        titulo="Cancelar consulta"
        onFechar={() => setCancelando(undefined)}
      >
        {cancelando && (
          <CancelarForm consulta={cancelando} onConcluir={() => setCancelando(undefined)} />
        )}
      </Dialogo>
    </main>
  );
}

function LinhaConsulta({
  consulta: c,
  children,
}: {
  consulta: Consulta;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-medium">
          {formatarDataDeInstante(c.dataHora)} às {formatarHora(c.dataHora)} — {c.animalNome}
        </p>
        <p className="text-xs text-muted">
          {TIPO_CONSULTA_ROTULO[c.tipo]} com {c.veterinarioNome}
          {c.motivo ? ` · ${c.motivo}` : ''}
          {c.status === 'Cancelada' && c.motivoCancelamento
            ? ` · Cancelada: ${c.motivoCancelamento}`
            : ''}
        </p>
      </div>
      {children}
    </li>
  );
}

// RN06: o cancelamento registra motivo, data, hora e quem cancelou (o próprio tutor).
function CancelarForm({ consulta, onConcluir }: { consulta: Consulta; onConcluir: () => void }) {
  const cancelar = useCancelarComoTutor();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string>();

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!motivo.trim()) {
      setErro('Informe o motivo do cancelamento.');
      return;
    }
    cancelar.mutate(
      { id: consulta.id, motivo: motivo.trim() },
      {
        onSuccess: () => {
          toast.success('Consulta cancelada.');
          onConcluir();
        },
        onError: (falha) => toast.error(mensagemDeErro(falha)),
      },
    );
  };

  return (
    <form noValidate onSubmit={enviar} className="mt-3 flex flex-col gap-4">
      <p className="text-sm text-muted">
        <strong>{consulta.animalNome}</strong> em {formatarDataDeInstante(consulta.dataHora)} às{' '}
        {formatarHora(consulta.dataHora)} com {consulta.veterinarioNome}.
      </p>
      <TextAreaField
        label="Motivo do cancelamento"
        obrigatorio
        value={motivo}
        onChange={(e) => {
          setMotivo(e.target.value);
          setErro(undefined);
        }}
        erro={erro}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={cancelar.isPending}>
          Voltar
        </Button>
        <Button type="submit" variant="secondary" loading={cancelar.isPending}>
          Cancelar consulta
        </Button>
      </div>
    </form>
  );
}

// LGPD, art. 18: o tutor baixa a cópia dos próprios dados; correção e eliminação são pedidas à recepção.
function MeusDados() {
  const [baixando, setBaixando] = useState(false);

  const baixar = async () => {
    setBaixando(true);
    try {
      baixarJson('meus-dados-vetcare.json', await areaTutorService.meusDados());
      toast.success('Cópia dos seus dados gerada.');
    } catch (erro) {
      toast.error(mensagemDeErro(erro));
    } finally {
      setBaixando(false);
    }
  };

  return (
    <Secao
      icone="🛡️"
      titulo="Meus dados (LGPD)"
      acoes={
        <Button variant="outline" size="sm" onClick={baixar} loading={baixando}>
          Baixar meus dados
        </Button>
      }
    >
      <p className="text-sm text-muted">
        Baixe uma cópia dos seus dados e dos dados dos seus animais. Para corrigir ou pedir a
        eliminação dos dados, procure a recepção. Saiba mais na{' '}
        <Link to="/privacidade" className="font-semibold text-primary-dark hover:underline">
          política de privacidade
        </Link>
        .
      </p>
    </Secao>
  );
}
