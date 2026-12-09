import type { FiltroPaginado, Pagina } from '../models/comum';
import type { TipoConsulta } from '../models/consulta';
import type {
  Cobranca,
  CobrancaResumo,
  CriarCobrancaRequest,
  FiltroSituacaoCobranca,
  FormaPagamento,
  IndicadoresFinanceiro,
  ItemCobrancaRequest,
  PrecoAtendimento,
} from '../models/financeiro';
import { api } from './api';

export type FiltroCobrancas = FiltroPaginado & {
  situacao?: FiltroSituacaoCobranca;
  tutorId?: number;
};

export const financeiroService = {
  precos: () => api.get<PrecoAtendimento[]>('/Financeiro/precos').then((r) => r.data),

  salvarPreco: (tipo: TipoConsulta, valor: number) =>
    api.put<PrecoAtendimento>(`/Financeiro/precos/${tipo}`, { valor }).then((r) => r.data),

  indicadores: () => api.get<IndicadoresFinanceiro>('/Financeiro/indicadores').then((r) => r.data),

  listar: (filtro: FiltroCobrancas) =>
    api
      .get<Pagina<CobrancaResumo>>('/Financeiro/cobrancas', { params: filtro })
      .then((r) => r.data),

  obter: (id: number) => api.get<Cobranca>(`/Financeiro/cobrancas/${id}`).then((r) => r.data),

  criar: (dados: CriarCobrancaRequest) =>
    api.post<Cobranca>('/Financeiro/cobrancas', dados).then((r) => r.data),

  adicionarItem: (id: number, item: ItemCobrancaRequest) =>
    api.post<Cobranca>(`/Financeiro/cobrancas/${id}/itens`, item).then((r) => r.data),

  registrarPagamento: (id: number, valor: number, forma: FormaPagamento) =>
    api
      .post<Cobranca>(`/Financeiro/cobrancas/${id}/pagamentos`, { valor, forma })
      .then((r) => r.data),

  concederDesconto: (id: number, valor: number, motivo: string) =>
    api
      .put<Cobranca>(`/Financeiro/cobrancas/${id}/desconto`, { valor, motivo })
      .then((r) => r.data),
};
