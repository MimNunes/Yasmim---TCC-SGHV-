import { z } from 'zod';
import { TAMANHOS_INTERNACAO as T } from '../models/internacao';

const maximo = (n: number) => `Use no máximo ${n} caracteres.`;

// Espelha InternarRequestValidator.
export const internarSchema = z.object({
  animalId: z.number({ error: 'Selecione o paciente.' }).int().positive('Selecione o paciente.'),
  leitoId: z.string().min(1, 'Escolha o leito.'),
  motivo: z
    .string()
    .trim()
    .min(1, 'Informe o motivo da internação.')
    .max(T.motivo, maximo(T.motivo)),
  status: z.enum(['EmObservacao', 'EmTratamento', 'Estavel', 'Grave']),
});

export type InternarForm = z.infer<typeof internarSchema>;

// RN11: a alta médica é registrada com um resumo.
export const altaSchema = z.object({
  resumoAlta: z
    .string()
    .trim()
    .min(1, 'Descreva a alta médica (condição de saída e orientações).')
    .max(T.resumoAlta, maximo(T.resumoAlta)),
});

export const leitoSchema = z.object({
  identificacao: z
    .string()
    .trim()
    .min(1, 'Informe a identificação do leito (ex.: Canil 03).')
    .max(T.leito, maximo(T.leito)),
});
