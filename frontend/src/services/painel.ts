import { api } from './api';

// Espelha backend/VetCareApi/DTOs/Painel.
export type Indicadores = {
  consultasHoje: number;
  pacientesAtivos: number;
  responsaveisAtivos: number;
  internacoesAtivas: number;
};

export type Veterinario = {
  id: number;
  nome: string;
  crmv: string | null;
  especialidade: string | null;
};

export const painelService = {
  indicadores: () => api.get<Indicadores>('/Painel/indicadores').then((r) => r.data),
};

export const veterinariosService = {
  // Lista enxuta, acessível a qualquer funcionário (ex.: escolher o veterinário da consulta).
  listar: () => api.get<Veterinario[]>('/Veterinarios').then((r) => r.data),
};
