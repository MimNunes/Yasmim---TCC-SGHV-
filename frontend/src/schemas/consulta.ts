import { z } from 'zod';
import { type Consulta, DURACAO_PADRAO, type SalvarConsultaRequest } from '../models/consulta';
import { agoraBrasilia, partesBrasilia } from '../utils/formatadores';

// Espelha SalvarConsultaRequestValidator. Conflito de horário (RN04) só o back-end sabe verificar.
export const consultaSchema = z
  .object({
    animalId: z.number({ error: 'Selecione o paciente.' }).int().positive('Selecione o paciente.'),
    veterinarioId: z.string().min(1, 'Selecione o veterinário.'),
    data: z.string().min(1, 'Informe a data.'),
    hora: z.string().min(1, 'Informe o horário.'),
    duracaoMinutos: z.string(),
    tipo: z.enum(['Consulta', 'Retorno', 'Vacinacao', 'Cirurgia', 'Emergencia'], {
      error: 'Informe o tipo de atendimento.',
    }),
    motivo: z.string().trim().max(500),
    observacoes: z.string().trim().max(2000),
  })
  .refine(
    (f) => {
      const agora = agoraBrasilia();
      return `${f.data}T${f.hora}` > `${agora.data}T${agora.hora}`;
    },
    { path: ['hora'], message: 'Não é possível agendar no passado.' },
  );

export type ConsultaFormEntrada = z.input<typeof consultaSchema>;
export type ConsultaForm = z.output<typeof consultaSchema>;

export function consultaFormVazio(p: {
  animalId?: number;
  data?: string;
  veterinarioId?: number;
}): Partial<ConsultaFormEntrada> {
  return {
    animalId: p.animalId,
    veterinarioId: p.veterinarioId ? String(p.veterinarioId) : '',
    data: p.data ?? agoraBrasilia().data,
    hora: '',
    duracaoMinutos: String(DURACAO_PADRAO),
    tipo: 'Consulta',
    motivo: '',
    observacoes: '',
  };
}

export function consultaParaForm(c: Consulta): ConsultaFormEntrada {
  const { data, hora } = partesBrasilia(c.dataHora);
  return {
    animalId: c.animalId,
    veterinarioId: String(c.veterinarioId),
    data,
    hora,
    duracaoMinutos: String(c.duracaoMinutos),
    tipo: c.tipo,
    motivo: c.motivo ?? '',
    observacoes: c.observacoes ?? '',
  };
}

// Data e hora vão sem fuso: a API interpreta como horário de Brasília (independe do fuso do navegador).
export function formParaRequest(f: ConsultaForm): SalvarConsultaRequest {
  return {
    animalId: f.animalId,
    veterinarioId: Number(f.veterinarioId),
    dataHora: `${f.data}T${f.hora}:00`,
    duracaoMinutos: Number(f.duracaoMinutos),
    tipo: f.tipo,
    motivo: f.motivo || null,
    observacoes: f.observacoes || null,
  };
}
