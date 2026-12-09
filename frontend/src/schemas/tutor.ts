import { z } from 'zod';
import type { SalvarTutorRequest, Tutor } from '../models/tutor';
import { cpfValido, somenteDigitos } from '../utils/documentos';
import { formatarCep, formatarCpf, formatarTelefone } from '../utils/formatadores';

export const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const;

const opcional = (max: number, mensagem?: string) =>
  z
    .string()
    .trim()
    .max(max, mensagem ?? `Máximo de ${max} caracteres.`);

// Espelha o SalvarTutorRequestValidator do back-end (RN03), que continua sendo a autoridade.
export const tutorSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome.').max(150, 'Máximo de 150 caracteres.'),
  cpf: z.string().min(1, 'Informe o CPF.').refine(cpfValido, 'CPF inválido.'),
  telefone: z
    .string()
    .min(1, 'Informe o telefone.')
    .refine(
      (t) => [10, 11].includes(somenteDigitos(t).length),
      'Telefone inválido. Informe DDD e número.',
    ),
  email: z.union([z.literal(''), z.email('E-mail inválido.').max(256)]),
  cep: z.string().refine((c) => !c || somenteDigitos(c).length === 8, 'CEP inválido.'),
  logradouro: opcional(150),
  numero: opcional(10),
  complemento: opcional(60),
  bairro: opcional(80),
  cidade: opcional(80),
  uf: z.union([z.literal(''), z.enum(UFS)]),
});

export type TutorForm = z.infer<typeof tutorSchema>;

export const tutorFormVazio: TutorForm = {
  nome: '',
  cpf: '',
  telefone: '',
  email: '',
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
};

export function tutorParaForm(t: Tutor): TutorForm {
  return {
    nome: t.nome,
    cpf: formatarCpf(t.cpf),
    telefone: formatarTelefone(t.telefone),
    email: t.email ?? '',
    cep: formatarCep(t.cep),
    logradouro: t.logradouro ?? '',
    numero: t.numero ?? '',
    complemento: t.complemento ?? '',
    bairro: t.bairro ?? '',
    cidade: t.cidade ?? '',
    uf: (t.uf as TutorForm['uf']) ?? '',
  };
}

// Campos vazios viram null; CPF, telefone e CEP vão só com dígitos.
export function formParaRequest(f: TutorForm): SalvarTutorRequest {
  const ou = (v: string) => v.trim() || null;
  return {
    nome: f.nome.trim(),
    cpf: somenteDigitos(f.cpf),
    telefone: somenteDigitos(f.telefone),
    email: ou(f.email),
    cep: ou(somenteDigitos(f.cep)),
    logradouro: ou(f.logradouro),
    numero: ou(f.numero),
    complemento: ou(f.complemento),
    bairro: ou(f.bairro),
    cidade: ou(f.cidade),
    uf: ou(f.uf),
  };
}
