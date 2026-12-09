import type {
  EncerrarProntuarioRequest,
  Prontuario,
  ProntuarioResumo,
  RegistroClinico,
} from '../models/prontuario';
import { api } from './api';

export const prontuariosService = {
  listarPorAnimal: (animalId: number) =>
    api.get<ProntuarioResumo[]>('/Prontuarios', { params: { animalId } }).then((r) => r.data),

  obter: (id: number) => api.get<Prontuario>(`/Prontuarios/${id}`).then((r) => r.data),

  abrir: (consultaId: number) =>
    api.post<Prontuario>('/Prontuarios', { consultaId }).then((r) => r.data),

  salvar: (id: number, dados: RegistroClinico) =>
    api.put<Prontuario>(`/Prontuarios/${id}`, dados).then((r) => r.data),

  encerrar: (id: number, dados: EncerrarProntuarioRequest) =>
    api.post<Prontuario>(`/Prontuarios/${id}/encerrar`, dados).then((r) => r.data),

  aditar: (id: number, texto: string) =>
    api.post<Prontuario>(`/Prontuarios/${id}/aditamentos`, { texto }).then((r) => r.data),
};
