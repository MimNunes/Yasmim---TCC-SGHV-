import { z } from 'zod';
import { type EmitirReceituarioRequest, TAMANHOS_RECEITUARIO as T } from '../models/receituario';

const paraNumero = (valor: string) => {
  const v = valor.trim();
  return Number(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v);
};
const maximo = (n: number) => `Use no máximo ${n} caracteres.`;

// Espelha ItemReceituarioRequestValidator. Item do estoque: itemEstoqueId preenchido; "dispensar" só para ele.
const itemSchema = z
  .object({
    itemEstoqueId: z.number().nullable(),
    medicamento: z.string().trim().max(T.medicamento, maximo(T.medicamento)),
    // Só para exibir disponibilidade no formulário (não vai à API).
    unidade: z.string(),
    disponivel: z.number().nullable(),
    posologia: z
      .string()
      .trim()
      .min(1, 'Informe a posologia (dose, frequência e duração).')
      .max(T.posologia, maximo(T.posologia)),
    dispensar: z.boolean(),
    quantidade: z.string(),
  })
  .refine((i) => !!i.itemEstoqueId || !!i.medicamento.trim(), {
    path: ['medicamento'],
    message: 'Informe o medicamento.',
  })
  .refine(
    (i) =>
      !i.dispensar ||
      (!Number.isNaN(paraNumero(i.quantidade)) &&
        paraNumero(i.quantidade) > 0 &&
        Math.round(paraNumero(i.quantidade) * 100) / 100 === paraNumero(i.quantidade)),
    { path: ['quantidade'], message: 'Informe a quantidade a dispensar.' },
  );

export const receituarioSchema = z.object({
  orientacoes: z.string().trim().max(T.orientacoes, maximo(T.orientacoes)),
  itens: z.array(itemSchema).min(1, 'Inclua ao menos um medicamento.').max(20),
});

export type ReceituarioForm = z.infer<typeof receituarioSchema>;
export type ItemReceituarioForm = ReceituarioForm['itens'][number];

export const itemVazio = (): ItemReceituarioForm => ({
  itemEstoqueId: null,
  medicamento: '',
  unidade: '',
  disponivel: null,
  posologia: '',
  dispensar: false,
  quantidade: '',
});

export const receituarioVazio = (): ReceituarioForm => ({ orientacoes: '', itens: [itemVazio()] });

export const formParaReceituario = (
  prontuarioId: number,
  f: ReceituarioForm,
): EmitirReceituarioRequest => ({
  prontuarioId,
  orientacoes: f.orientacoes.trim() || null,
  itens: f.itens.map((i) => ({
    itemEstoqueId: i.itemEstoqueId,
    medicamento: i.itemEstoqueId ? null : i.medicamento.trim(),
    posologia: i.posologia.trim(),
    quantidadeDispensada: i.itemEstoqueId && i.dispensar ? paraNumero(i.quantidade) : null,
  })),
});

export const quantidadeDigitada = (valor: string) => paraNumero(valor);
