import { z } from 'zod';
import { paraValor } from '../models/financeiro';

// Valor em reais digitado em pt-BR; duas casas, como no banco.
const valor = (mensagemVazio: string, permitirZero: boolean) =>
  z
    .string()
    .trim()
    .min(1, mensagemVazio)
    .refine((v) => !Number.isNaN(paraValor(v)), 'Valor inválido.')
    .refine(
      (v) => (permitirZero ? paraValor(v) >= 0 : paraValor(v) > 0),
      permitirZero ? 'O valor não pode ser negativo.' : 'Informe um valor maior que zero.',
    )
    .refine(
      (v) => Math.round(paraValor(v) * 100) / 100 === paraValor(v),
      'Use no máximo duas casas decimais.',
    );

export const itemCobrancaSchema = z.object({
  descricao: z.string().trim().min(1, 'Descreva o item.').max(200),
  quantidade: valor('Informe a quantidade.', false),
  valorUnitario: valor('Informe o valor.', true),
});

export type ItemCobrancaForm = z.infer<typeof itemCobrancaSchema>;

export const itemCobrancaVazio = (): ItemCobrancaForm => ({
  descricao: '',
  quantidade: '1',
  valorUnitario: '',
});

export const novaCobrancaSchema = z.object({
  tutorId: z
    .number({ error: 'Selecione o responsável.' })
    .int()
    .positive('Selecione o responsável.'),
  descricao: z.string().trim().min(1, 'Descreva a cobrança.').max(200),
  item: itemCobrancaSchema,
});

export type NovaCobrancaForm = z.infer<typeof novaCobrancaSchema>;

// RN16: o limite (saldo) é conferido também pela API.
export const pagamentoSchema = z.object({
  valor: valor('Informe o valor recebido.', false),
  forma: z.enum(['Dinheiro', 'Pix', 'CartaoDebito', 'CartaoCredito']),
});

export type PagamentoForm = z.infer<typeof pagamentoSchema>;

// RN17
export const descontoSchema = z.object({
  valor: valor('Informe o valor do desconto.', true),
  motivo: z.string().trim().min(1, 'Informe o motivo do desconto.').max(300),
});

export type DescontoForm = z.infer<typeof descontoSchema>;

export const precoSchema = z.object({ valor: valor('Informe o valor.', true) });
