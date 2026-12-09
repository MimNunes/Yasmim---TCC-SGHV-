import type { Animal, AnimalResumo, SalvarAnimalRequest } from '../models/animal';
import type { FiltroPaginado, Pagina } from '../models/comum';
import { api } from './api';

export type FiltroAnimais = FiltroPaginado & { tutorId?: number };

export const animaisService = {
  listar: (filtro: FiltroAnimais) =>
    api.get<Pagina<AnimalResumo>>('/Animais', { params: filtro }).then((r) => r.data),

  obter: (id: number) => api.get<Animal>(`/Animais/${id}`).then((r) => r.data),

  criar: (dados: SalvarAnimalRequest) => api.post<Animal>('/Animais', dados).then((r) => r.data),

  atualizar: (id: number, dados: SalvarAnimalRequest) =>
    api.put<Animal>(`/Animais/${id}`, dados).then((r) => r.data),

  alterarSituacao: (id: number, ativo: boolean) =>
    api.post(`/Animais/${id}/${ativo ? 'reativar' : 'inativar'}`),
};
