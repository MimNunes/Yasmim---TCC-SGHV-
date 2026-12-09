import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SalvarAnimalRequest } from '../models/animal';
import { animaisService, type FiltroAnimais } from '../services/animais';
import { tutoresKeys } from './useTutores';

export const animaisKeys = {
  todos: ['animais'] as const,
  lista: (filtro: FiltroAnimais) => ['animais', 'lista', filtro] as const,
  detalhe: (id: number) => ['animais', 'detalhe', id] as const,
};

export function useAnimais(filtro: FiltroAnimais, habilitado = true) {
  return useQuery({
    queryKey: animaisKeys.lista(filtro),
    queryFn: () => animaisService.listar(filtro),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

export function useAnimal(id: number, habilitado = true) {
  return useQuery({
    queryKey: animaisKeys.detalhe(id),
    queryFn: () => animaisService.obter(id),
    enabled: habilitado,
  });
}

// Animais aparecem também no detalhe e na contagem do tutor: invalida os dois.
function useInvalidarAnimaisETutores() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: animaisKeys.todos }),
      queryClient.invalidateQueries({ queryKey: tutoresKeys.todos }),
      // Contagem de pacientes ativos na tela inicial.
      queryClient.invalidateQueries({ queryKey: ['painel'] }),
    ]);
}

export function useSalvarAnimal(id?: number) {
  const invalidar = useInvalidarAnimaisETutores();
  return useMutation({
    mutationFn: (dados: SalvarAnimalRequest) =>
      id ? animaisService.atualizar(id, dados) : animaisService.criar(dados),
    onSuccess: invalidar,
  });
}

export function useAlterarSituacaoAnimal(id: number) {
  const invalidar = useInvalidarAnimaisETutores();
  return useMutation({
    mutationFn: (ativo: boolean) => animaisService.alterarSituacao(id, ativo),
    onSuccess: invalidar,
  });
}
