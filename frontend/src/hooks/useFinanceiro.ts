import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TipoConsulta } from '../models/consulta';
import type {
  CriarCobrancaRequest,
  FormaPagamento,
  ItemCobrancaRequest,
} from '../models/financeiro';
import { type FiltroCobrancas, financeiroService } from '../services/financeiro';

export const financeiroKeys = {
  todos: ['financeiro'] as const,
  precos: ['financeiro', 'precos'] as const,
  indicadores: ['financeiro', 'indicadores'] as const,
  lista: (filtro: FiltroCobrancas) => ['financeiro', 'lista', filtro] as const,
  detalhe: (id: number) => ['financeiro', 'detalhe', id] as const,
};

export function usePrecos() {
  return useQuery({ queryKey: financeiroKeys.precos, queryFn: financeiroService.precos });
}

export function useIndicadoresFinanceiro() {
  return useQuery({ queryKey: financeiroKeys.indicadores, queryFn: financeiroService.indicadores });
}

export function useCobrancas(filtro: FiltroCobrancas, habilitado = true) {
  return useQuery({
    queryKey: financeiroKeys.lista(filtro),
    queryFn: () => financeiroService.listar(filtro),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

export function useCobranca(id: number) {
  return useQuery({
    queryKey: financeiroKeys.detalhe(id),
    queryFn: () => financeiroService.obter(id),
  });
}

function useInvalidar() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: financeiroKeys.todos });
}

export function useSalvarPreco() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ tipo, valor }: { tipo: TipoConsulta; valor: number }) =>
      financeiroService.salvarPreco(tipo, valor),
    onSuccess: invalidar,
  });
}

export function useCriarCobranca() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (dados: CriarCobrancaRequest) => financeiroService.criar(dados),
    onSuccess: invalidar,
  });
}

export function useAdicionarItem(id: number) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (item: ItemCobrancaRequest) => financeiroService.adicionarItem(id, item),
    onSuccess: invalidar,
  });
}

export function useRegistrarPagamento(id: number) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ valor, forma }: { valor: number; forma: FormaPagamento }) =>
      financeiroService.registrarPagamento(id, valor, forma),
    onSuccess: invalidar,
  });
}

export function useConcederDesconto(id: number) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ valor, motivo }: { valor: number; motivo: string }) =>
      financeiroService.concederDesconto(id, valor, motivo),
    onSuccess: invalidar,
  });
}
