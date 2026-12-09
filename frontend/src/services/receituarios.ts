import type {
  EmitirReceituarioRequest,
  Receituario,
  ReceituarioResumo,
} from '../models/receituario';
import { api } from './api';

export type FiltroReceituarios = { prontuarioId?: number; animalId?: number };

export const receituariosService = {
  listar: (filtro: FiltroReceituarios) =>
    api.get<ReceituarioResumo[]>('/Receituarios', { params: filtro }).then((r) => r.data),

  obter: (id: number) => api.get<Receituario>(`/Receituarios/${id}`).then((r) => r.data),

  emitir: (dados: EmitirReceituarioRequest) =>
    api.post<Receituario>('/Receituarios', dados).then((r) => r.data),
};
