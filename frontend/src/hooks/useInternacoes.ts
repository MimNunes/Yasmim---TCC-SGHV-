import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InternarRequest, StatusInternacao } from '../models/internacao';
import { type FiltroInternacoes, internacoesService } from '../services/internacoes';

export const internacoesKeys = {
  todos: ['internacoes'] as const,
  lista: (filtro: FiltroInternacoes) => ['internacoes', 'lista', filtro] as const,
  detalhe: (id: number) => ['internacoes', 'detalhe', id] as const,
  leitos: (incluirInativos: boolean) => ['internacoes', 'leitos', incluirInativos] as const,
};

export function useInternacoes(filtro: FiltroInternacoes) {
  return useQuery({
    queryKey: internacoesKeys.lista(filtro),
    queryFn: () => internacoesService.listar(filtro),
  });
}

export function useInternacao(id: number) {
  return useQuery({
    queryKey: internacoesKeys.detalhe(id),
    queryFn: () => internacoesService.obter(id),
  });
}

export function useLeitos(incluirInativos = false) {
  return useQuery({
    queryKey: internacoesKeys.leitos(incluirInativos),
    queryFn: () => internacoesService.listarLeitos(incluirInativos),
  });
}

// Internar, mudar status e dar alta mexem nos leitos e no indicador da tela inicial.
function useInvalidar() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: internacoesKeys.todos }),
      queryClient.invalidateQueries({ queryKey: ['painel'] }),
    ]);
}

export function useInternar() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (dados: InternarRequest) => internacoesService.internar(dados),
    onSuccess: invalidar,
  });
}

export function useAlterarStatusInternacao(id: number) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (status: StatusInternacao) => internacoesService.alterarStatus(id, status),
    onSuccess: invalidar,
  });
}

export function useDarAlta(id: number) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (resumo: string) => internacoesService.darAlta(id, resumo),
    onSuccess: invalidar,
  });
}

export function useCriarLeito() {
  const invalidar = useInvalidar();
  return useMutation({ mutationFn: internacoesService.criarLeito, onSuccess: invalidar });
}

export function useAlterarSituacaoLeito() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) =>
      internacoesService.alterarSituacaoLeito(id, ativo),
    onSuccess: invalidar,
  });
}
