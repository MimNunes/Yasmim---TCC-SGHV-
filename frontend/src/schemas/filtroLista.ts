import { z } from 'zod';
import type { FiltroLista } from '../pages/responsaveis/ResponsaveisLista';

// Search params das listas. Valores inválidos na URL viram undefined em vez de quebrar a página.
export const filtroListaSchema = z.object({
  busca: z.string().optional().catch(undefined),
  pagina: z.number().int().min(1).optional().catch(undefined),
  inativos: z.boolean().optional().catch(undefined),
});

type FiltroListaUrl = z.infer<typeof filtroListaSchema>;

export function filtroDaUrl(s: FiltroListaUrl): FiltroLista {
  return { busca: s.busca ?? '', pagina: s.pagina ?? 1, inativos: s.inativos ?? false };
}

// Omite valores padrão para manter a URL limpa (ex.: /cadastros/pacientes em vez de ?pagina=1).
export function filtroParaUrl(
  atual: FiltroListaUrl,
  mudanca: Partial<FiltroLista>,
): FiltroListaUrl {
  const f = { ...filtroDaUrl(atual), ...mudanca };
  return {
    busca: f.busca || undefined,
    pagina: f.pagina > 1 ? f.pagina : undefined,
    inativos: f.inativos || undefined,
  };
}
