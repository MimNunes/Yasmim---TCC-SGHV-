import { z } from 'zod';
import { DURACAO_PADRAO } from '../models/consulta';
import {
  type Prontuario,
  type RegistroClinico,
  TAMANHO_ADITAMENTO,
  TAMANHO_CAMPO_CLINICO,
} from '../models/prontuario';
import { agoraBrasilia } from '../utils/formatadores';

const campoClinico = z
  .string()
  .max(TAMANHO_CAMPO_CLINICO, `Use no máximo ${TAMANHO_CAMPO_CLINICO} caracteres.`);

// Espelha SalvarProntuarioRequestValidator. Todos opcionais enquanto o atendimento está aberto.
export const registroClinicoSchema = z.object({
  anamnese: campoClinico,
  diagnostico: campoClinico,
  evolucaoClinica: campoClinico,
  tratamento: campoClinico,
});

export type RegistroClinicoForm = z.infer<typeof registroClinicoSchema>;

export const registroParaForm = (p: Prontuario): RegistroClinicoForm => ({
  anamnese: p.anamnese ?? '',
  diagnostico: p.diagnostico ?? '',
  evolucaoClinica: p.evolucaoClinica ?? '',
  tratamento: p.tratamento ?? '',
});

const vazioParaNulo = (v: string) => (v.trim() ? v.trim() : null);

export const formParaRegistro = (f: RegistroClinicoForm): RegistroClinico => ({
  anamnese: vazioParaNulo(f.anamnese),
  diagnostico: vazioParaNulo(f.diagnostico),
  evolucaoClinica: vazioParaNulo(f.evolucaoClinica),
  tratamento: vazioParaNulo(f.tratamento),
});

// RN09 — mesma regra do back-end, para avisar antes de enviar.
export const podeEncerrar = (f: RegistroClinicoForm) =>
  !!f.diagnostico.trim() || !!f.evolucaoClinica.trim();

// RN22: retorno opcional no encerramento. Espelha RetornoRequestValidator.
export const retornoSchema = z
  .object({
    agendar: z.boolean(),
    data: z.string(),
    hora: z.string(),
    duracaoMinutos: z.string(),
    motivo: z.string().trim().max(500),
  })
  .superRefine((f, ctx) => {
    if (!f.agendar) return;
    if (!f.data) ctx.addIssue({ code: 'custom', path: ['data'], message: 'Informe a data.' });
    if (!f.hora) ctx.addIssue({ code: 'custom', path: ['hora'], message: 'Informe o horário.' });
    const agora = agoraBrasilia();
    if (f.data && f.hora && `${f.data}T${f.hora}` <= `${agora.data}T${agora.hora}`)
      ctx.addIssue({
        code: 'custom',
        path: ['hora'],
        message: 'O retorno precisa ser depois de agora.',
      });
  });

export type RetornoForm = z.infer<typeof retornoSchema>;

export const retornoFormVazio = (): RetornoForm => ({
  agendar: false,
  data: '',
  hora: '',
  duracaoMinutos: String(DURACAO_PADRAO),
  motivo: '',
});

export const aditamentoSchema = z.object({
  texto: z
    .string()
    .trim()
    .min(1, 'Descreva a correção ou o complemento.')
    .max(TAMANHO_ADITAMENTO, `Use no máximo ${TAMANHO_ADITAMENTO} caracteres.`),
});

export type AditamentoForm = z.infer<typeof aditamentoSchema>;
