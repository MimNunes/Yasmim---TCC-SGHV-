import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  EntradaEstoqueRequest,
  SaidaEstoqueRequest,
  SalvarItemEstoqueRequest,
} from '../models/estoque';
import { estoqueService, type FiltroEstoque } from '../services/estoque';

export const estoqueKeys = {
  todos: ['estoque'] as const,
  lista: (filtro: FiltroEstoque) => ['estoque', 'lista', filtro] as const,
  indicadores: ['estoque', 'indicadores'] as const,
  detalhe: (id: number) => ['estoque', 'detalhe', id] as const,
  movimentacoes: (id: number, pagina: number) => ['estoque', 'movimentacoes', id, pagina] as const,
};

export function useItensEstoque(filtro: FiltroEstoque) {
  return useQuery({
    queryKey: estoqueKeys.lista(filtro),
    queryFn: () => estoqueService.listar(filtro),
    placeholderData: keepPreviousData,
  });
}

// Também alimenta o selo de alertas do bloco "SuperVet" da tela inicial (RN12).
export function useIndicadoresEstoque(habilitado = true) {
  return useQuery({
    queryKey: estoqueKeys.indicadores,
    queryFn: estoqueService.indicadores,
    enabled: habilitado,
  });
}

export function useItemEstoque(id: number, habilitado = true) {
  return useQuery({
    queryKey: estoqueKeys.detalhe(id),
    queryFn: () => estoqueService.obter(id),
    enabled: habilitado,
  });
}

export function useMovimentacoes(id: number, pagina: number, tamanhoPagina: number) {
  return useQuery({
    queryKey: estoqueKeys.movimentacoes(id, pagina),
    queryFn: () => estoqueService.movimentacoes(id, pagina, tamanhoPagina),
    placeholderData: keepPreviousData,
  });
}

// Toda escrita muda saldo, alertas e histórico.
function useInvalidarEstoque() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: estoqueKeys.todos });
}

export function useSalvarItemEstoque(id?: number) {
  const invalidar = useInvalidarEstoque();
  return useMutation({
    mutationFn: (dados: SalvarItemEstoqueRequest) =>
      id ? estoqueService.atualizar(id, dados) : estoqueService.criar(dados),
    onSuccess: invalidar,
  });
}

export function useAlterarSituacaoItem(id: number) {
  const invalidar = useInvalidarEstoque();
  return useMutation({
    mutationFn: (ativo: boolean) => estoqueService.alterarSituacao(id, ativo),
    onSuccess: invalidar,
  });
}

export function useRegistrarEntrada(id: number) {
  const invalidar = useInvalidarEstoque();
  return useMutation({
    mutationFn: (dados: EntradaEstoqueRequest) => estoqueService.registrarEntrada(id, dados),
    onSuccess: invalidar,
  });
}

export function useRegistrarSaida(id: number) {
  const invalidar = useInvalidarEstoque();
  return useMutation({
    mutationFn: (dados: SaidaEstoqueRequest) => estoqueService.registrarSaida(id, dados),
    onSuccess: invalidar,
  });
}
