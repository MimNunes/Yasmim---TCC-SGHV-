import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SalvarConsultaRequest } from '../models/consulta';
import { areaTutorService } from '../services/areaTutor';

export const areaTutorKeys = {
  todos: ['area-tutor'] as const,
  cadastro: ['area-tutor', 'cadastro'] as const,
  animal: (id: number) => ['area-tutor', 'animal', id] as const,
  vacinas: (id: number) => ['area-tutor', 'vacinas', id] as const,
  historico: (id: number) => ['area-tutor', 'historico', id] as const,
  consultas: ['area-tutor', 'consultas'] as const,
  veterinarios: ['area-tutor', 'veterinarios'] as const,
};

export function useMeuCadastro() {
  return useQuery({ queryKey: areaTutorKeys.cadastro, queryFn: areaTutorService.cadastro });
}

export function useMeuAnimal(id: number) {
  return useQuery({
    queryKey: areaTutorKeys.animal(id),
    queryFn: () => areaTutorService.animal(id),
  });
}

export function useVacinasDoMeuAnimal(id: number) {
  return useQuery({
    queryKey: areaTutorKeys.vacinas(id),
    queryFn: () => areaTutorService.vacinas(id),
  });
}

export function useHistoricoDoMeuAnimal(id: number) {
  return useQuery({
    queryKey: areaTutorKeys.historico(id),
    queryFn: () => areaTutorService.historico(id),
  });
}

export function useMinhasConsultas() {
  return useQuery({ queryKey: areaTutorKeys.consultas, queryFn: areaTutorService.consultas });
}

export function useVeterinariosParaTutor() {
  return useQuery({
    queryKey: areaTutorKeys.veterinarios,
    queryFn: areaTutorService.veterinarios,
    staleTime: 5 * 60_000,
  });
}

export function useAgendarComoTutor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: SalvarConsultaRequest) => areaTutorService.agendar(dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: areaTutorKeys.consultas }),
  });
}

export function useCancelarComoTutor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) =>
      areaTutorService.cancelar(id, motivo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: areaTutorKeys.consultas }),
  });
}
