import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EmitirReceituarioRequest } from '../models/receituario';
import { type FiltroReceituarios, receituariosService } from '../services/receituarios';

export const receituariosKeys = {
  todos: ['receituarios'] as const,
  lista: (filtro: FiltroReceituarios) => ['receituarios', 'lista', filtro] as const,
  detalhe: (id: number) => ['receituarios', 'detalhe', id] as const,
};

export function useReceituarios(filtro: FiltroReceituarios) {
  return useQuery({
    queryKey: receituariosKeys.lista(filtro),
    queryFn: () => receituariosService.listar(filtro),
  });
}

export function useReceituario(id: number) {
  return useQuery({
    queryKey: receituariosKeys.detalhe(id),
    queryFn: () => receituariosService.obter(id),
  });
}

// A emissão baixa o estoque (RN13): invalida também saldos e alertas do estoque.
export function useEmitirReceituario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: EmitirReceituarioRequest) => receituariosService.emitir(dados),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: receituariosKeys.todos }),
        queryClient.invalidateQueries({ queryKey: ['estoque'] }),
      ]),
  });
}
