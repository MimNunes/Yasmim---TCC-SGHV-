// Espelha backend/VetCareApi/DTOs/Prontuarios.
import type { TipoConsulta } from './consulta';

export type Aditamento = {
  id: number;
  texto: string;
  dataRegistro: string; // UTC
  veterinarioNome: string;
};

export type ProntuarioResumo = {
  id: number;
  consultaId: number;
  consultaDataHora: string;
  tipoConsulta: TipoConsulta;
  veterinarioNome: string;
  dataAbertura: string;
  dataEncerramento: string | null;
  diagnostico: string | null;
  quantidadeAditamentos: number;
  encerrado: boolean;
};

export type Prontuario = {
  id: number;
  consultaId: number;
  consultaDataHora: string;
  tipoConsulta: TipoConsulta;
  motivoConsulta: string | null;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  animalRaca: string | null;
  animalDataNascimento: string;
  animalPeso: number | null;
  animalAlergias: string | null;
  tutorId: number;
  tutorNome: string;
  tutorTelefone: string;
  veterinarioId: number;
  veterinarioNome: string;
  veterinarioCrmv: string | null;
  dataAbertura: string;
  dataEncerramento: string | null;
  anamnese: string | null;
  diagnostico: string | null;
  evolucaoClinica: string | null;
  tratamento: string | null;
  retornoConsultaId: number | null;
  retornoDataHora: string | null;
  aditamentos: Aditamento[];
  encerrado: boolean;
};

export type RegistroClinico = {
  anamnese: string | null;
  diagnostico: string | null;
  evolucaoClinica: string | null;
  tratamento: string | null;
};

// RN22. "AAAA-MM-DDTHH:mm:00" sem fuso (horário de Brasília), como na agenda.
export type RetornoRequest = {
  dataHora: string;
  duracaoMinutos: number;
  motivo?: string | null;
};

export type EncerrarProntuarioRequest = RegistroClinico & { retorno?: RetornoRequest | null };

export const TAMANHO_CAMPO_CLINICO = 4000;
export const TAMANHO_ADITAMENTO = 2000;
