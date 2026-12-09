// Espelha backend/VetCareApi/DTOs/Consultas.

export type TipoConsulta = 'Consulta' | 'Retorno' | 'Vacinacao' | 'Cirurgia' | 'Emergencia';
export type StatusConsulta = 'Agendada' | 'Confirmada' | 'Realizada' | 'Cancelada' | 'Faltou';

export const TIPO_CONSULTA_ROTULO: Record<TipoConsulta, string> = {
  Consulta: 'Consulta',
  Retorno: 'Retorno',
  Vacinacao: 'Vacinação',
  Cirurgia: 'Cirurgia',
  Emergencia: 'Emergência',
};

export const STATUS_CONSULTA_ROTULO: Record<StatusConsulta, string> = {
  Agendada: 'Agendada',
  Confirmada: 'Confirmada',
  Realizada: 'Realizada',
  Cancelada: 'Cancelada',
  Faltou: 'Faltou',
};

// 30 min é o padrão (sem escolha explícita); as demais opções cobrem procedimentos mais longos.
export const DURACAO_PADRAO = 30;
export const DURACOES = [15, 20, 30, 45, 60, 90, 120, 180, 240];

export type SalvarConsultaRequest = {
  animalId: number;
  veterinarioId: number;
  // "AAAA-MM-DDTHH:mm:00" SEM fuso: a API interpreta como horário de Brasília.
  dataHora: string;
  duracaoMinutos: number;
  tipo: TipoConsulta;
  motivo?: string | null;
  observacoes?: string | null;
};

export type Consulta = {
  id: number;
  dataHora: string; // UTC ("…Z")
  fim: string; // UTC
  duracaoMinutos: number;
  tipo: TipoConsulta;
  status: StatusConsulta;
  motivo: string | null;
  observacoes: string | null;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  tutorId: number;
  tutorNome: string;
  tutorTelefone: string;
  veterinarioId: number;
  veterinarioNome: string;
  dataCriacao: string;
  agendadoPorNome: string;
  dataCancelamento: string | null;
  motivoCancelamento: string | null;
  canceladoPorNome: string | null;
  // RF04: preenchido quando o veterinário inicia o atendimento.
  prontuarioId: number | null;
};

// Com o atendimento iniciado, a consulta não é mais reagendada nem cancelada.
export const podeAlterar = (c: Consulta) =>
  (c.status === 'Agendada' || c.status === 'Confirmada') && c.prontuarioId === null;

export const emAtendimento = (c: Consulta) =>
  (c.status === 'Agendada' || c.status === 'Confirmada') && c.prontuarioId !== null;

// RN05 — mesma regra do back-end, usada só para orientar a interface.
export const ANTECEDENCIA_CANCELAMENTO_MS = 2 * 60 * 60 * 1000;
export const podeCancelar = (c: Consulta, agora = Date.now()) =>
  podeAlterar(c) && new Date(c.dataHora).getTime() - agora >= ANTECEDENCIA_CANCELAMENTO_MS;
