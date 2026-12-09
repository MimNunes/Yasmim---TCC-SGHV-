import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CriarFuncionarioRequest, SalvarFuncionarioRequest } from '../models/funcionario';
import { type FiltroFuncionarios, funcionariosService } from '../services/funcionarios';

export const funcionariosKeys = {
  todos: ['funcionarios'] as const,
  lista: (filtro: FiltroFuncionarios) => ['funcionarios', 'lista', filtro] as const,
  detalhe: (id: number) => ['funcionarios', 'detalhe', id] as const,
};

export function useFuncionarios(filtro: FiltroFuncionarios) {
  return useQuery({
    queryKey: funcionariosKeys.lista(filtro),
    queryFn: () => funcionariosService.listar(filtro),
    placeholderData: keepPreviousData,
  });
}

export function useFuncionario(id: number | undefined) {
  return useQuery({
    queryKey: funcionariosKeys.detalhe(id ?? 0),
    queryFn: () => funcionariosService.obter(id as number),
    enabled: !!id,
  });
}

export function useSalvarFuncionario(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    // Na edição a senha não é enviada; no cadastro ela é obrigatória (credenciais do RF09).
    mutationFn: (dados: CriarFuncionarioRequest | SalvarFuncionarioRequest) =>
      id
        ? funcionariosService.atualizar(id, dados)
        : funcionariosService.criar(dados as CriarFuncionarioRequest),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: funcionariosKeys.todos }),
  });
}

export function useAlterarSituacaoFuncionario(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ativo: boolean) => funcionariosService.alterarSituacao(id, ativo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: funcionariosKeys.todos }),
  });
}

export function useRedefinirSenha(id: number) {
  return useMutation({
    mutationFn: (novaSenha: string) => funcionariosService.redefinirSenha(id, novaSenha),
  });
}
