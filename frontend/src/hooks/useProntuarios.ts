import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EncerrarProntuarioRequest, RegistroClinico } from '../models/prontuario';
import { prontuariosService } from '../services/prontuarios';

export const prontuariosKeys = {
  todos: ['prontuarios'] as const,
  doAnimal: (animalId: number) => ['prontuarios', 'animal', animalId] as const,
  detalhe: (id: number) => ['prontuarios', 'detalhe', id] as const,
};

export function useHistoricoClinico(animalId: number) {
  return useQuery({
    queryKey: prontuariosKeys.doAnimal(animalId),
    queryFn: () => prontuariosService.listarPorAnimal(animalId),
  });
}

export function useProntuario(id: number) {
  return useQuery({
    queryKey: prontuariosKeys.detalhe(id),
    queryFn: () => prontuariosService.obter(id),
  });
}

// Abrir e encerrar mexem na agenda (botão da consulta, status "Realizada", retorno da RN22).
function useInvalidarProntuarios() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: prontuariosKeys.todos }),
      queryClient.invalidateQueries({ queryKey: ['consultas'] }),
      queryClient.invalidateQueries({ queryKey: ['painel'] }),
    ]);
}

export function useAbrirProntuario() {
  const invalidar = useInvalidarProntuarios();
  return useMutation({ mutationFn: prontuariosService.abrir, onSuccess: invalidar });
}

export function useSalvarProntuario(id: number) {
  const invalidar = useInvalidarProntuarios();
  return useMutation({
    mutationFn: (dados: RegistroClinico) => prontuariosService.salvar(id, dados),
    onSuccess: invalidar,
  });
}

export function useEncerrarProntuario(id: number) {
  const invalidar = useInvalidarProntuarios();
  return useMutation({
    mutationFn: (dados: EncerrarProntuarioRequest) => prontuariosService.encerrar(id, dados),
    onSuccess: invalidar,
  });
}

export function useAditarProntuario(id: number) {
  const invalidar = useInvalidarProntuarios();
  return useMutation({
    mutationFn: (texto: string) => prontuariosService.aditar(id, texto),
    onSuccess: invalidar,
  });
}
