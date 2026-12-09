import type { FiltroPaginado, Pagina } from '../models/comum';
import type {
  CriarFuncionarioRequest,
  Funcionario,
  FuncionarioResumo,
  PerfilFuncionario,
  SalvarFuncionarioRequest,
} from '../models/funcionario';
import { api } from './api';

export type FiltroFuncionarios = FiltroPaginado & { perfil?: PerfilFuncionario };

export const funcionariosService = {
  listar: (filtro: FiltroFuncionarios) =>
    api.get<Pagina<FuncionarioResumo>>('/Funcionarios', { params: filtro }).then((r) => r.data),

  obter: (id: number) => api.get<Funcionario>(`/Funcionarios/${id}`).then((r) => r.data),

  criar: (dados: CriarFuncionarioRequest) =>
    api.post<Funcionario>('/Funcionarios', dados).then((r) => r.data),

  atualizar: (id: number, dados: SalvarFuncionarioRequest) =>
    api.put<Funcionario>(`/Funcionarios/${id}`, dados).then((r) => r.data),

  alterarSituacao: (id: number, ativo: boolean) =>
    api.post(`/Funcionarios/${id}/${ativo ? 'reativar' : 'inativar'}`),

  redefinirSenha: (id: number, novaSenha: string) =>
    api.post(`/Funcionarios/${id}/redefinir-senha`, { novaSenha }),
};
