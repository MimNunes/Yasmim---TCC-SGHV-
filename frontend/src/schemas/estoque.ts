import { z } from 'zod';
import {
  type EntradaEstoqueRequest,
  type ItemEstoque,
  type MotivoMovimentacao,
  type SaidaEstoqueRequest,
  type SalvarItemEstoqueRequest,
  TAMANHOS_ESTOQUE as T,
} from '../models/estoque';
import { hojeIso } from '../utils/formatadores';

// Quantidades em pt-BR ("2,5" ou "1.250,5"); sem vírgula, o ponto é decimal ("0.5"). Duas casas, como no banco.
const paraNumero = (valor: string) => {
  const v = valor.trim();
  return Number(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v);
};
const maximo = (n: number) => `Use no máximo ${n} caracteres.`;
const vazioParaNulo = (v: string) => (v.trim() ? v.trim() : null);

const quantidade = (mensagemVazio: string, permitirZero = false) =>
  z
    .string()
    .trim()
    .min(1, mensagemVazio)
    .refine((v) => !Number.isNaN(paraNumero(v)), 'Número inválido.')
    .refine(
      (v) => (permitirZero ? paraNumero(v) >= 0 : paraNumero(v) > 0),
      permitirZero ? 'Não pode ser negativo.' : 'Informe uma quantidade maior que zero.',
    )
    .refine((v) => paraNumero(v) < 1_000_000, 'Valor muito alto.')
    .refine(
      (v) => Math.round(paraNumero(v) * 100) / 100 === paraNumero(v),
      'Use no máximo duas casas decimais.',
    );

// Espelha SalvarItemEstoqueRequestValidator.
export const itemEstoqueSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome do item.').max(T.nome, maximo(T.nome)),
  tipo: z.enum(['Medicamento', 'Insumo'], { error: 'Informe se é medicamento ou insumo.' }),
  principioAtivo: z.string().trim().max(T.principioAtivo, maximo(T.principioAtivo)),
  concentracao: z.string().trim().max(T.concentracao, maximo(T.concentracao)),
  unidade: z
    .string()
    .trim()
    .min(1, 'Informe a unidade de contagem (ex.: comprimidos, mL, frascos).')
    .max(T.unidade, maximo(T.unidade)),
  estoqueMinimo: quantidade('Informe o estoque mínimo (0 se não houver).', true),
  observacoes: z.string().trim().max(T.observacoes, maximo(T.observacoes)),
});

export type ItemEstoqueForm = z.infer<typeof itemEstoqueSchema>;

export const itemEstoqueVazio = (): Partial<ItemEstoqueForm> => ({
  nome: '',
  tipo: 'Medicamento',
  principioAtivo: '',
  concentracao: '',
  unidade: '',
  estoqueMinimo: '',
  observacoes: '',
});

export const itemParaForm = (i: ItemEstoque): ItemEstoqueForm => ({
  nome: i.nome,
  tipo: i.tipo,
  principioAtivo: i.principioAtivo ?? '',
  concentracao: i.concentracao ?? '',
  unidade: i.unidade,
  estoqueMinimo: String(i.estoqueMinimo).replace('.', ','),
  observacoes: i.observacoes ?? '',
});

export const formParaItem = (f: ItemEstoqueForm): SalvarItemEstoqueRequest => ({
  nome: f.nome.trim(),
  tipo: f.tipo,
  principioAtivo: vazioParaNulo(f.principioAtivo),
  concentracao: vazioParaNulo(f.concentracao),
  unidade: f.unidade.trim(),
  estoqueMinimo: paraNumero(f.estoqueMinimo),
  observacoes: vazioParaNulo(f.observacoes),
});

const motivo = z.enum(
  ['Compra', 'Doacao', 'Devolucao', 'UsoInterno', 'Perda', 'Vencimento', 'Ajuste'],
  { error: 'Escolha o motivo.' },
);
const observacao = z.string().trim().max(T.observacao, maximo(T.observacao));

// Espelha EntradaEstoqueRequestValidator; validade vencida é recusada também pela API.
export const entradaSchema = z.object({
  lote: z.string().trim().min(1, 'Informe o número do lote.').max(T.lote, maximo(T.lote)),
  validade: z
    .string()
    .min(1, 'Informe a validade do lote.')
    .refine((d) => d >= hojeIso(), 'Este lote já está vencido.'),
  quantidade: quantidade('Informe a quantidade.'),
  motivo,
  observacao,
});

export type EntradaForm = z.infer<typeof entradaSchema>;

export const entradaVazia = (): EntradaForm => ({
  lote: '',
  validade: '',
  quantidade: '',
  motivo: 'Compra',
  observacao: '',
});

export const formParaEntrada = (f: EntradaForm): EntradaEstoqueRequest => ({
  lote: f.lote.trim(),
  validade: f.validade,
  quantidade: paraNumero(f.quantidade),
  motivo: f.motivo as MotivoMovimentacao,
  observacao: vazioParaNulo(f.observacao),
});

// Lote vazio = o que vence primeiro (FEFO), decidido pela API.
export const saidaSchema = z
  .object({
    loteId: z.string(),
    quantidade: quantidade('Informe a quantidade.'),
    motivo,
    observacao,
  })
  .refine((f) => f.motivo !== 'Vencimento' || !!f.loteId, {
    path: ['loteId'],
    message: 'Para descartar por vencimento, escolha o lote vencido.',
  });

export type SaidaForm = z.infer<typeof saidaSchema>;

export const saidaVazia = (): SaidaForm => ({
  loteId: '',
  quantidade: '',
  motivo: 'UsoInterno',
  observacao: '',
});

export const formParaSaida = (f: SaidaForm): SaidaEstoqueRequest => ({
  loteId: f.loteId ? Number(f.loteId) : null,
  quantidade: paraNumero(f.quantidade),
  motivo: f.motivo as MotivoMovimentacao,
  observacao: vazioParaNulo(f.observacao),
});
