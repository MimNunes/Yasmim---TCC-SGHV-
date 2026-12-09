import type { Consulta, SalvarConsultaRequest } from '../models/consulta';
import { api } from './api';

export type FiltroConsultas = {
  // "AAAA-MM-DDTHH:mm:ss" sem fuso (horário de Brasília).
  inicio: string;
  fim: string;
  veterinarioId?: number;
  animalId?: number;
  incluirCanceladas?: boolean;
};

export const consultasService = {
  listar: (filtro: FiltroConsultas) =>
    api.get<Consulta[]>('/Consultas', { params: filtro }).then((r) => r.data),

  obter: (id: number) => api.get<Consulta>(`/Consultas/${id}`).then((r) => r.data),

  agendar: (dados: SalvarConsultaRequest) =>
    api.post<Consulta>('/Consultas', dados).then((r) => r.data),

  reagendar: (id: number, dados: SalvarConsultaRequest) =>
    api.put<Consulta>(`/Consultas/${id}`, dados).then((r) => r.data),

  confirmar: (id: number) => api.post<Consulta>(`/Consultas/${id}/confirmar`).then((r) => r.data),

  cancelar: (id: number, motivo: string) =>
    api.post<Consulta>(`/Consultas/${id}/cancelar`, { motivo }).then((r) => r.data),
};
