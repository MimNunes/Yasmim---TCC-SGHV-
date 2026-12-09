import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RegistrarVacinacaoRequest } from '../models/vacina';
import { vacinacoesService } from '../services/vacinacoes';

export const vacinacoesKeys = {
  todos: ['vacinacoes'] as const,
  carteira: (animalId: number) => ['vacinacoes', 'animal', animalId] as const,
  reforcos: (dias: number) => ['vacinacoes', 'reforcos', dias] as const,
};

export function useCarteiraVacinacao(animalId: number) {
  return useQuery({
    queryKey: vacinacoesKeys.carteira(animalId),
    queryFn: () => vacinacoesService.listarPorAnimal(animalId),
  });
}

export function useReforcosPendentes(dias: number) {
  return useQuery({
    queryKey: vacinacoesKeys.reforcos(dias),
    queryFn: () => vacinacoesService.reforcos(dias),
  });
}

// Uma dose nova muda a carteira e pode tirar um reforço da lista de pendentes (RN21).
export function useRegistrarVacinacao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: RegistrarVacinacaoRequest) => vacinacoesService.registrar(dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vacinacoesKeys.todos }),
  });
}
