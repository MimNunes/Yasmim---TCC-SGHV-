import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RegistrarResultadoRequest, SolicitarExameRequest } from '../models/exame';
import { examesService, type FiltroExames } from '../services/exames';

export const examesKeys = {
  todos: ['exames'] as const,
  lista: (filtro: FiltroExames) => ['exames', 'lista', filtro] as const,
  indicadores: ['exames', 'indicadores'] as const,
  detalhe: (id: number) => ['exames', 'detalhe', id] as const,
};

export function useExames(filtro: FiltroExames, habilitado = true) {
  return useQuery({
    queryKey: examesKeys.lista(filtro),
    queryFn: () => examesService.listar(filtro),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

export function useIndicadoresExames() {
  return useQuery({ queryKey: examesKeys.indicadores, queryFn: examesService.indicadores });
}

export function useExame(id: number, habilitado = true) {
  return useQuery({
    queryKey: examesKeys.detalhe(id),
    queryFn: () => examesService.obter(id),
    enabled: habilitado,
  });
}

// Toda escrita muda status, indicadores e listas (inclusive a seção de exames do prontuário).
function useInvalidarExames() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: examesKeys.todos });
}

export function useSolicitarExame() {
  const invalidar = useInvalidarExames();
  return useMutation({
    mutationFn: (dados: SolicitarExameRequest) => examesService.solicitar(dados),
    onSuccess: invalidar,
  });
}

export function useRegistrarResultado(id: number) {
  const invalidar = useInvalidarExames();
  return useMutation({
    mutationFn: (dados: RegistrarResultadoRequest) => examesService.registrarResultado(id, dados),
    onSuccess: invalidar,
  });
}

export function useInterpretarExame(id: number) {
  const invalidar = useInvalidarExames();
  return useMutation({
    mutationFn: (texto: string) => examesService.interpretar(id, texto),
    onSuccess: invalidar,
  });
}

export function useCancelarExame(id: number) {
  const invalidar = useInvalidarExames();
  return useMutation({
    mutationFn: (motivo: string) => examesService.cancelar(id, motivo),
    onSuccess: invalidar,
  });
}

export function useAnexarArquivo(id: number) {
  const invalidar = useInvalidarExames();
  return useMutation({
    mutationFn: (arquivo: File) => examesService.anexarArquivo(id, arquivo),
    onSuccess: invalidar,
  });
}

export function useRemoverArquivo(id: number) {
  const invalidar = useInvalidarExames();
  return useMutation({
    mutationFn: (arquivoId: number) => examesService.removerArquivo(id, arquivoId),
    onSuccess: invalidar,
  });
}
