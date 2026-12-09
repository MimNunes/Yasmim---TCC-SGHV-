import type { ReforcoPendente, RegistrarVacinacaoRequest, Vacinacao } from '../models/vacina';
import { api } from './api';

export const vacinacoesService = {
  listarPorAnimal: (animalId: number) =>
    api.get<Vacinacao[]>('/Vacinacoes', { params: { animalId } }).then((r) => r.data),

  reforcos: (dias: number) =>
    api.get<ReforcoPendente[]>('/Vacinacoes/reforcos', { params: { dias } }).then((r) => r.data),

  registrar: (dados: RegistrarVacinacaoRequest) =>
    api.post<Vacinacao>('/Vacinacoes', dados).then((r) => r.data),
};
