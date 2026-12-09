// Espelha backend/VetCareApi/DTOs/Internacoes.

export type StatusInternacao = 'EmObservacao' | 'EmTratamento' | 'Estavel' | 'Grave';

export type Leito = {
  id: number;
  identificacao: string;
  ativo: boolean;
  internacaoId: number | null;
  animalId: number | null;
  animalNome: string | null;
  status: StatusInternacao | null;
  ocupado: boolean;
};

export type Internacao = {
  id: number;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  animalAlergias: string | null;
  tutorId: number;
  tutorNome: string;
  tutorTelefone: string;
  leitoId: number;
  leitoIdentificacao: string;
  veterinarioNome: string;
  dataEntrada: string;
  motivo: string;
  status: StatusInternacao;
  dataSaida: string | null;
  veterinarioAltaNome: string | null;
  veterinarioAltaCrmv: string | null;
  resumoAlta: string | null;
  ativa: boolean;
};

export type InternarRequest = {
  animalId: number;
  leitoId: number;
  motivo: string;
  status: StatusInternacao;
};

export const STATUS_INTERNACAO_ROTULO: Record<StatusInternacao, string> = {
  EmObservacao: 'Em observação',
  EmTratamento: 'Em tratamento',
  Estavel: 'Estável',
  Grave: 'Grave',
};

export const STATUS_INTERNACAO = Object.keys(STATUS_INTERNACAO_ROTULO) as StatusInternacao[];

export const TAMANHOS_INTERNACAO = { leito: 50, motivo: 1000, resumoAlta: 2000 };
