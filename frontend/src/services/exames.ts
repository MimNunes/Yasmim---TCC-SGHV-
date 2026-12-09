import type { FiltroPaginado, Pagina } from '../models/comum';
import type {
  Exame,
  ExameResumo,
  FiltroSituacaoExame,
  IndicadoresExames,
  RegistrarResultadoRequest,
  SolicitarExameRequest,
} from '../models/exame';
import { api } from './api';

export type FiltroExames = FiltroPaginado & {
  situacao?: FiltroSituacaoExame;
  animalId?: number;
  prontuarioId?: number;
};

export const examesService = {
  listar: (filtro: FiltroExames) =>
    api.get<Pagina<ExameResumo>>('/Exames', { params: filtro }).then((r) => r.data),

  indicadores: () => api.get<IndicadoresExames>('/Exames/indicadores').then((r) => r.data),

  obter: (id: number) => api.get<Exame>(`/Exames/${id}`).then((r) => r.data),

  solicitar: (dados: SolicitarExameRequest) =>
    api.post<Exame>('/Exames', dados).then((r) => r.data),

  registrarResultado: (id: number, dados: RegistrarResultadoRequest) =>
    api.put<Exame>(`/Exames/${id}/resultado`, dados).then((r) => r.data),

  interpretar: (id: number, interpretacao: string) =>
    api.put<Exame>(`/Exames/${id}/interpretacao`, { interpretacao }).then((r) => r.data),

  cancelar: (id: number, motivo: string) =>
    api.post<Exame>(`/Exames/${id}/cancelar`, { motivo }).then((r) => r.data),

  anexarArquivo: (id: number, arquivo: File) => {
    const formulario = new FormData();
    formulario.append('arquivo', arquivo);
    return api.post<Exame>(`/Exames/${id}/arquivos`, formulario).then((r) => r.data);
  },

  removerArquivo: (id: number, arquivoId: number) =>
    api.delete<Exame>(`/Exames/${id}/arquivos/${arquivoId}`).then((r) => r.data),

  // O arquivo exige o token: baixa como Blob pelo Axios (que anexa o Authorization) em vez de um link direto.
  baixarArquivo: (id: number, arquivoId: number) =>
    api
      .get<Blob>(`/Exames/${id}/arquivos/${arquivoId}`, { responseType: 'blob' })
      .then((r) => r.data),
};
