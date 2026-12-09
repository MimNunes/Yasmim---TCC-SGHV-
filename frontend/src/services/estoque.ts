import type { FiltroPaginado, Pagina } from '../models/comum';
import type {
  EntradaEstoqueRequest,
  FiltroAlertaEstoque,
  IndicadoresEstoque,
  ItemEstoque,
  ItemEstoqueResumo,
  Movimentacao,
  SaidaEstoqueRequest,
  SalvarItemEstoqueRequest,
  TipoItemEstoque,
} from '../models/estoque';
import { api } from './api';

export type FiltroEstoque = FiltroPaginado & {
  tipo?: TipoItemEstoque;
  alerta?: FiltroAlertaEstoque;
};

export const estoqueService = {
  listar: (filtro: FiltroEstoque) =>
    api.get<Pagina<ItemEstoqueResumo>>('/Estoque', { params: filtro }).then((r) => r.data),

  indicadores: () => api.get<IndicadoresEstoque>('/Estoque/indicadores').then((r) => r.data),

  obter: (id: number) => api.get<ItemEstoque>(`/Estoque/${id}`).then((r) => r.data),

  criar: (dados: SalvarItemEstoqueRequest) =>
    api.post<ItemEstoque>('/Estoque', dados).then((r) => r.data),

  atualizar: (id: number, dados: SalvarItemEstoqueRequest) =>
    api.put<ItemEstoque>(`/Estoque/${id}`, dados).then((r) => r.data),

  alterarSituacao: (id: number, ativo: boolean) =>
    api.post(`/Estoque/${id}/${ativo ? 'reativar' : 'inativar'}`),

  movimentacoes: (id: number, pagina: number, tamanhoPagina: number) =>
    api
      .get<Pagina<Movimentacao>>(`/Estoque/${id}/movimentacoes`, {
        params: { pagina, tamanhoPagina },
      })
      .then((r) => r.data),

  registrarEntrada: (id: number, dados: EntradaEstoqueRequest) =>
    api.post<ItemEstoque>(`/Estoque/${id}/entradas`, dados).then((r) => r.data),

  registrarSaida: (id: number, dados: SaidaEstoqueRequest) =>
    api.post<ItemEstoque>(`/Estoque/${id}/saidas`, dados).then((r) => r.data),
};
