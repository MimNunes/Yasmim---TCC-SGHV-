// Espelha backend/VetCareApi/DTOs/AreaTutor. A área do tutor reaproveita os modelos de tutor, animal,
// vacinação e consulta; só o histórico tem formato próprio (sem as anotações internas da equipe).
import type { TipoConsulta } from './consulta';

export type AtendimentoTutor = {
  prontuarioId: number;
  dataHora: string; // UTC
  tipo: TipoConsulta;
  veterinarioNome: string;
  dataEncerramento: string; // UTC
  diagnostico: string | null;
  tratamento: string | null;
  retornoDataHora: string | null; // UTC
};

// Tipos que o próprio tutor pode agendar: cirurgia e emergência são marcadas pela equipe.
export const TIPOS_AGENDAVEIS_TUTOR: TipoConsulta[] = ['Consulta', 'Retorno', 'Vacinacao'];
