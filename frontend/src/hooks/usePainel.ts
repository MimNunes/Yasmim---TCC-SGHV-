import { useQuery } from '@tanstack/react-query';
import { painelService, veterinariosService } from '../services/painel';

export function useIndicadores() {
  return useQuery({
    queryKey: ['painel', 'indicadores'],
    queryFn: painelService.indicadores,
    // Números da tela inicial: atualiza ao voltar para ela, sem refazer a cada render.
    staleTime: 60_000,
  });
}

export function useVeterinarios() {
  return useQuery({
    queryKey: ['veterinarios'],
    queryFn: veterinariosService.listar,
    staleTime: 5 * 60_000,
  });
}
