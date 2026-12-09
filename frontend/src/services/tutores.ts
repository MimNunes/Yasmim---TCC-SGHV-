import type { FiltroPaginado, Pagina } from '../models/comum';
import type { SalvarTutorRequest, Tutor, TutorResumo } from '../models/tutor';
import { api } from './api';

export const tutoresService = {
  listar: (filtro: FiltroPaginado) =>
    api.get<Pagina<TutorResumo>>('/Tutores', { params: filtro }).then((r) => r.data),

  obter: (id: number) => api.get<Tutor>(`/Tutores/${id}`).then((r) => r.data),

  criar: (dados: SalvarTutorRequest) => api.post<Tutor>('/Tutores', dados).then((r) => r.data),

  atualizar: (id: number, dados: SalvarTutorRequest) =>
    api.put<Tutor>(`/Tutores/${id}`, dados).then((r) => r.data),

  // Área do tutor: cria o login do responsável ou redefine a senha.
  definirAcesso: (id: number, senha: string) =>
    api.put<Tutor>(`/Tutores/${id}/acesso`, { senha }).then((r) => r.data),

  // LGPD: cópia dos dados do titular (JSON) e eliminação por anonimização — administrador.
  exportarDados: (id: number) => api.get<unknown>(`/Tutores/${id}/dados`).then((r) => r.data),

  anonimizar: (id: number) => api.post(`/Tutores/${id}/anonimizar`),

  alterarSituacao: (id: number, ativo: boolean) =>
    api.post(`/Tutores/${id}/${ativo ? 'reativar' : 'inativar'}`),
};
