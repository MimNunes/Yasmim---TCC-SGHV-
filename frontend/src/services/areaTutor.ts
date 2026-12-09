import type { Animal } from '../models/animal';
import type { AtendimentoTutor } from '../models/areaTutor';
import type { Consulta, SalvarConsultaRequest } from '../models/consulta';
import type { Tutor } from '../models/tutor';
import type { Vacinacao } from '../models/vacina';
import { api } from './api';
import type { Veterinario } from './painel';

// Endpoints /MinhaArea: o responsável é sempre o do token (perfil Tutor).
export const areaTutorService = {
  cadastro: () => api.get<Tutor>('/MinhaArea').then((r) => r.data),

  // LGPD: cópia dos próprios dados (JSON).
  meusDados: () => api.get<unknown>('/MinhaArea/dados').then((r) => r.data),

  animal: (id: number) => api.get<Animal>(`/MinhaArea/animais/${id}`).then((r) => r.data),

  vacinas: (id: number) =>
    api.get<Vacinacao[]>(`/MinhaArea/animais/${id}/vacinas`).then((r) => r.data),

  historico: (id: number) =>
    api.get<AtendimentoTutor[]>(`/MinhaArea/animais/${id}/historico`).then((r) => r.data),

  consultas: () => api.get<Consulta[]>('/MinhaArea/consultas').then((r) => r.data),

  veterinarios: () => api.get<Veterinario[]>('/MinhaArea/veterinarios').then((r) => r.data),

  agendar: (dados: SalvarConsultaRequest) =>
    api.post<Consulta>('/MinhaArea/consultas', dados).then((r) => r.data),

  cancelar: (id: number, motivo: string) =>
    api.post<Consulta>(`/MinhaArea/consultas/${id}/cancelar`, { motivo }).then((r) => r.data),
};
