import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FiltroPaginado } from '../models/comum';
import type { SalvarTutorRequest } from '../models/tutor';
import { tutoresService } from '../services/tutores';

export const tutoresKeys = {
  todos: ['tutores'] as const,
  lista: (filtro: FiltroPaginado) => ['tutores', 'lista', filtro] as const,
  detalhe: (id: number) => ['tutores', 'detalhe', id] as const,
};

export function useTutores(filtro: FiltroPaginado, habilitado = true) {
  return useQuery({
    queryKey: tutoresKeys.lista(filtro),
    queryFn: () => tutoresService.listar(filtro),
    // Mantém a página anterior visível enquanto a próxima carrega (sem "piscar" a tabela).
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

export function useTutor(id: number | undefined) {
  return useQuery({
    queryKey: tutoresKeys.detalhe(id ?? 0),
    queryFn: () => tutoresService.obter(id as number),
    enabled: !!id,
  });
}

export function useSalvarTutor(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: SalvarTutorRequest) =>
      id ? tutoresService.atualizar(id, dados) : tutoresService.criar(dados),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tutoresKeys.todos }),
        queryClient.invalidateQueries({ queryKey: ['painel'] }),
      ]),
  });
}

export function useDefinirAcessoTutor(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (senha: string) => tutoresService.definirAcesso(id, senha),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tutoresKeys.todos }),
  });
}

export function useAnonimizarTutor(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => tutoresService.anonimizar(id),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tutoresKeys.todos }),
        // Chave literal: useAnimais já importa este arquivo.
        queryClient.invalidateQueries({ queryKey: ['animais'] }),
        queryClient.invalidateQueries({ queryKey: ['painel'] }),
      ]),
  });
}

export function useAlterarSituacaoTutor(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ativo: boolean) => tutoresService.alterarSituacao(id, ativo),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tutoresKeys.todos }),
        queryClient.invalidateQueries({ queryKey: ['painel'] }),
      ]),
  });
}
