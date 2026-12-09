import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SalvarConsultaRequest } from '../models/consulta';
import { consultasService, type FiltroConsultas } from '../services/consultas';

export const consultasKeys = {
  todos: ['consultas'] as const,
  lista: (filtro: FiltroConsultas) => ['consultas', 'lista', filtro] as const,
  detalhe: (id: number) => ['consultas', 'detalhe', id] as const,
};

export function useConsultas(filtro: FiltroConsultas, habilitado = true) {
  return useQuery({
    queryKey: consultasKeys.lista(filtro),
    queryFn: () => consultasService.listar(filtro),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

export function useConsulta(id: number | undefined) {
  return useQuery({
    queryKey: consultasKeys.detalhe(id ?? 0),
    queryFn: () => consultasService.obter(id as number),
    enabled: !!id,
  });
}

// Toda mudança na agenda afeta as listas e o indicador "Consultas hoje" da tela inicial.
function useInvalidarAgenda() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: consultasKeys.todos }),
      queryClient.invalidateQueries({ queryKey: ['painel'] }),
    ]);
}

export function useSalvarConsulta(id?: number) {
  const invalidar = useInvalidarAgenda();
  return useMutation({
    mutationFn: (dados: SalvarConsultaRequest) =>
      id ? consultasService.reagendar(id, dados) : consultasService.agendar(dados),
    onSuccess: invalidar,
  });
}

export function useConfirmarConsulta() {
  const invalidar = useInvalidarAgenda();
  return useMutation({ mutationFn: consultasService.confirmar, onSuccess: invalidar });
}

export function useCancelarConsulta() {
  const invalidar = useInvalidarAgenda();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) =>
      consultasService.cancelar(id, motivo),
    onSuccess: invalidar,
  });
}
