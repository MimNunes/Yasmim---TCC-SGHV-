import { z } from 'zod';
import {
  type CategoriaExame,
  type Exame,
  type PrioridadeExame,
  type RegistrarResultadoRequest,
  type SituacaoParametro,
  type SolicitarExameRequest,
  TAMANHOS_EXAME as T,
} from '../models/exame';

const maximo = (n: number) => `Use no máximo ${n} caracteres.`;
const vazioParaNulo = (v: string) => (v.trim() ? v.trim() : null);

// Espelha SolicitarExameRequestValidator.
export const solicitarExameSchema = z.object({
  animalId: z.number({ error: 'Selecione o paciente.' }).int().positive('Selecione o paciente.'),
  categoria: z.enum(['Laboratorial', 'Imagem', 'Microbiologia', 'Outros']),
  tipo: z.string().trim().min(1, 'Escolha o tipo de exame.').max(T.tipo, maximo(T.tipo)),
  prioridade: z.enum(['Normal', 'Urgente', 'Emergencia']),
  prazoHoras: z.string(),
  hipoteseDiagnostica: z.string().max(T.hipotese, maximo(T.hipotese)),
  observacoesLaboratorio: z.string().max(T.observacoes, maximo(T.observacoes)),
});

export type SolicitarExameForm = z.infer<typeof solicitarExameSchema>;

export const solicitarExameVazio = (animalId?: number): Partial<SolicitarExameForm> => ({
  animalId,
  categoria: 'Laboratorial' as CategoriaExame,
  tipo: '',
  prioridade: 'Normal' as PrioridadeExame,
  prazoHoras: '24',
  hipoteseDiagnostica: '',
  observacoesLaboratorio: '',
});

export const formParaSolicitacao = (
  f: SolicitarExameForm,
  prontuarioId?: number,
): SolicitarExameRequest => ({
  animalId: f.animalId,
  prontuarioId: prontuarioId ?? null,
  categoria: f.categoria,
  tipo: f.tipo.trim(),
  prioridade: f.prioridade,
  prazoHoras: f.prazoHoras ? Number(f.prazoHoras) : null,
  hipoteseDiagnostica: vazioParaNulo(f.hipoteseDiagnostica),
  observacoesLaboratorio: vazioParaNulo(f.observacoesLaboratorio),
});

// Espelha RegistrarResultadoRequestValidator / ParametroExameRequestValidator.
const parametroSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'Informe o parâmetro.')
    .max(T.parametroNome, maximo(T.parametroNome)),
  resultado: z
    .string()
    .trim()
    .min(1, 'Informe o resultado.')
    .max(T.parametroResultado, maximo(T.parametroResultado)),
  referencia: z.string().max(T.parametroReferencia, maximo(T.parametroReferencia)),
  situacao: z.enum(['Normal', 'Baixo', 'Alto', 'Alterado']),
});

export const resultadoSchema = z.object({
  laudo: z.string().max(T.laudo, maximo(T.laudo)),
  parametros: z.array(parametroSchema).max(60, 'Informe no máximo 60 parâmetros.'),
});

export type ResultadoForm = z.infer<typeof resultadoSchema>;

export const parametroVazio = () => ({
  nome: '',
  resultado: '',
  referencia: '',
  situacao: 'Normal' as SituacaoParametro,
});

export const resultadoParaForm = (e: Exame): ResultadoForm => ({
  laudo: e.laudo ?? '',
  parametros: e.parametros.map((p) => ({
    nome: p.nome,
    resultado: p.resultado,
    referencia: p.referencia ?? '',
    situacao: p.situacao,
  })),
});

export const formParaResultado = (f: ResultadoForm): RegistrarResultadoRequest => ({
  laudo: vazioParaNulo(f.laudo),
  parametros: f.parametros.map((p) => ({
    nome: p.nome.trim(),
    resultado: p.resultado.trim(),
    referencia: vazioParaNulo(p.referencia),
    situacao: p.situacao,
  })),
});

export const interpretacaoSchema = z.object({
  interpretacao: z
    .string()
    .trim()
    .min(1, 'Escreva a interpretação.')
    .max(T.interpretacao, maximo(T.interpretacao)),
});

export const cancelamentoExameSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(1, 'Informe o motivo do cancelamento.')
    .max(T.motivoCancelamento, maximo(T.motivoCancelamento)),
});
