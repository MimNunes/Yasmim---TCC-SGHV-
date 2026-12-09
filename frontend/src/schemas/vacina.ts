import { z } from 'zod';
import { type RegistrarVacinacaoRequest, TAMANHOS_VACINA as T } from '../models/vacina';
import { hojeIso } from '../utils/formatadores';

const maximo = (n: number) => `Use no máximo ${n} caracteres.`;

// Espelha RegistrarVacinacaoRequestValidator (RN20).
export const vacinacaoSchema = z
  .object({
    imunobiologico: z
      .string()
      .trim()
      .min(1, 'Informe o imunobiológico (vacina).')
      .max(T.imunobiologico, maximo(T.imunobiologico)),
    dataAplicacao: z
      .string()
      .min(1, 'Informe a data de aplicação.')
      .refine((d) => d <= hojeIso(), 'A data de aplicação não pode estar no futuro.'),
    lote: z.string().trim().min(1, 'Informe o lote da vacina.').max(T.lote, maximo(T.lote)),
    dataReforco: z.string().min(1, 'Informe a data prevista do reforço.'),
    observacoes: z.string().trim().max(T.observacoes, maximo(T.observacoes)),
  })
  .refine((f) => !f.dataAplicacao || !f.dataReforco || f.dataReforco > f.dataAplicacao, {
    path: ['dataReforco'],
    message: 'O reforço deve ser depois da data de aplicação.',
  });

export type VacinacaoForm = z.infer<typeof vacinacaoSchema>;

export const vacinacaoVazia = (): VacinacaoForm => ({
  imunobiologico: '',
  dataAplicacao: hojeIso(),
  lote: '',
  dataReforco: '',
  observacoes: '',
});

export const formParaVacinacao = (
  animalId: number,
  f: VacinacaoForm,
): RegistrarVacinacaoRequest => ({
  animalId,
  imunobiologico: f.imunobiologico.trim(),
  dataAplicacao: f.dataAplicacao,
  lote: f.lote.trim(),
  dataReforco: f.dataReforco,
  observacoes: f.observacoes.trim() || null,
});
