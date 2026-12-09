import type { Internacao, InternarRequest, Leito, StatusInternacao } from '../models/internacao';
import { api } from './api';

export type FiltroInternacoes = { ativas?: boolean; animalId?: number };

export const internacoesService = {
  listar: (filtro: FiltroInternacoes) =>
    api.get<Internacao[]>('/Internacoes', { params: filtro }).then((r) => r.data),

  obter: (id: number) => api.get<Internacao>(`/Internacoes/${id}`).then((r) => r.data),

  internar: (dados: InternarRequest) =>
    api.post<Internacao>('/Internacoes', dados).then((r) => r.data),

  alterarStatus: (id: number, status: StatusInternacao) =>
    api.put<Internacao>(`/Internacoes/${id}/status`, { status }).then((r) => r.data),

  darAlta: (id: number, resumoAlta: string) =>
    api.post<Internacao>(`/Internacoes/${id}/alta`, { resumoAlta }).then((r) => r.data),

  listarLeitos: (incluirInativos = false) =>
    api.get<Leito[]>('/Leitos', { params: { incluirInativos } }).then((r) => r.data),

  criarLeito: (identificacao: string) =>
    api.post<Leito>('/Leitos', { identificacao }).then((r) => r.data),

  alterarSituacaoLeito: (id: number, ativo: boolean) =>
    api.post(`/Leitos/${id}/${ativo ? 'reativar' : 'inativar'}`),
};
