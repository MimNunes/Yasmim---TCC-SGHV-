import { z } from 'zod';
import type { Funcionario, SalvarFuncionarioRequest } from '../models/funcionario';
import { cpfValido, somenteDigitos } from '../utils/documentos';
import { formatarCep, formatarCpf, formatarTelefone, hojeIso } from '../utils/formatadores';
import { UFS } from './tutor';

const paraNumero = (valor: string) => Number(valor.replace(/\./g, '').replace(',', '.'));
const opcional = (max: number) => z.string().trim().max(max, `Máximo de ${max} caracteres.`);

// Mesma política do back-end (Identity + RegrasSenha).
export const senhaSchema = z
  .string()
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .regex(/[A-Z]/, 'A senha deve conter ao menos uma letra maiúscula.')
  .regex(/[a-z]/, 'A senha deve conter ao menos uma letra minúscula.')
  .regex(/[0-9]/, 'A senha deve conter ao menos um número.');

// Espelha SalvarFuncionarioRequestValidator / CriarFuncionarioRequestValidator.
const base = z.object({
  nome: z.string().trim().min(1, 'Informe o nome completo.').max(150),
  cpf: z.string().min(1, 'Informe o CPF.').refine(cpfValido, 'CPF inválido.'),
  rg: opcional(20),
  dataNascimento: z.string().refine((d) => !d || d < hojeIso(), 'Data de nascimento inválida.'),
  sexo: z.enum(['', 'Feminino', 'Masculino', 'NaoInformado']),

  cargo: z.string().trim().min(1, 'Informe o cargo.').max(60),
  departamento: opcional(60),
  tipoContrato: z.enum(['', 'Clt', 'Pj', 'Estagio', 'Temporario', 'Autonomo']),
  dataAdmissao: z.string().min(1, 'Informe a data de admissão.'),
  salario: z
    .string()
    .trim()
    .refine((s) => !s || (!Number.isNaN(paraNumero(s)) && paraNumero(s) >= 0), 'Salário inválido.'),
  cargaHoraria: z
    .string()
    .trim()
    .refine(
      (c) => !c || (Number.isInteger(Number(c)) && Number(c) >= 1 && Number(c) <= 60),
      'Carga horária semanal entre 1 e 60 horas.',
    ),
  crmv: z
    .string()
    .trim()
    .refine(
      (c) => !c || /^CRMV-?\s?[A-Z]{2}\s?\d{1,6}$/i.test(c),
      'CRMV inválido. Use o formato CRMV-UF 00000.',
    ),
  especialidade: opcional(100),
  atendeCirurgia: z.boolean(),

  telefone: z
    .string()
    .min(1, 'Informe o telefone.')
    .refine(
      (t) => [10, 11].includes(somenteDigitos(t).length),
      'Telefone inválido. Informe DDD e número.',
    ),
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail. Ele é o login do funcionário.')
    .pipe(z.email('E-mail inválido.')),
  cep: z.string().refine((c) => !c || somenteDigitos(c).length === 8, 'CEP inválido.'),
  cidade: opcional(80),
  uf: z.union([z.literal(''), z.enum(UFS)]),

  perfil: z.enum(['Administrador', 'Veterinario', 'Atendente'], {
    error: 'Selecione o perfil de acesso.',
  }),
});

// RN07 depende de identificar o veterinário: CRMV obrigatório para esse perfil.
const exigirCrmv = <T extends { perfil?: string; crmv: string }>(f: T, ctx: z.RefinementCtx) => {
  if (f.perfil === 'Veterinario' && !f.crmv.trim())
    ctx.addIssue({ code: 'custom', path: ['crmv'], message: 'Informe o CRMV do veterinário.' });
};

export const funcionarioEdicaoSchema = base.superRefine(exigirCrmv);

export const funcionarioCadastroSchema = base
  .extend({ senha: senhaSchema, confirmacaoSenha: z.string() })
  .superRefine(exigirCrmv)
  .refine((f) => f.senha === f.confirmacaoSenha, {
    path: ['confirmacaoSenha'],
    message: 'As senhas não conferem.',
  });

export type FuncionarioFormValores = z.infer<typeof base> & {
  senha?: string;
  confirmacaoSenha?: string;
};

export const funcionarioFormVazio: Omit<FuncionarioFormValores, 'perfil'> & {
  perfil?: FuncionarioFormValores['perfil'];
} = {
  nome: '',
  cpf: '',
  rg: '',
  dataNascimento: '',
  sexo: '',
  cargo: '',
  departamento: '',
  tipoContrato: '',
  dataAdmissao: '',
  salario: '',
  cargaHoraria: '',
  crmv: '',
  especialidade: '',
  atendeCirurgia: false,
  telefone: '',
  email: '',
  cep: '',
  cidade: '',
  uf: '',
  senha: '',
  confirmacaoSenha: '',
};

export function funcionarioParaForm(f: Funcionario): FuncionarioFormValores {
  return {
    nome: f.nome,
    cpf: formatarCpf(f.cpf),
    rg: f.rg ?? '',
    dataNascimento: f.dataNascimento ?? '',
    sexo: f.sexo ?? '',
    cargo: f.cargo,
    departamento: f.departamento ?? '',
    tipoContrato: f.tipoContrato ?? '',
    dataAdmissao: f.dataAdmissao,
    salario:
      f.salario == null ? '' : f.salario.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
    cargaHoraria: f.cargaHoraria == null ? '' : String(f.cargaHoraria),
    crmv: f.crmv ?? '',
    especialidade: f.especialidade ?? '',
    atendeCirurgia: f.atendeCirurgia,
    telefone: formatarTelefone(f.telefone),
    email: f.email,
    cep: formatarCep(f.cep),
    cidade: f.cidade ?? '',
    uf: (f.uf as FuncionarioFormValores['uf']) ?? '',
    perfil: f.perfil,
  };
}

export function formParaRequest(
  f: FuncionarioFormValores,
): SalvarFuncionarioRequest & { senha?: string } {
  const ou = (v: string) => v.trim() || null;
  return {
    nome: f.nome.trim(),
    cpf: somenteDigitos(f.cpf),
    rg: ou(f.rg),
    dataNascimento: ou(f.dataNascimento),
    sexo: f.sexo || null,
    cargo: f.cargo.trim(),
    departamento: ou(f.departamento),
    tipoContrato: f.tipoContrato || null,
    dataAdmissao: f.dataAdmissao,
    salario: f.salario ? paraNumero(f.salario) : null,
    cargaHoraria: f.cargaHoraria ? Number(f.cargaHoraria) : null,
    crmv: ou(f.crmv),
    especialidade: ou(f.especialidade),
    atendeCirurgia: f.atendeCirurgia,
    telefone: somenteDigitos(f.telefone),
    email: f.email.trim(),
    cep: ou(somenteDigitos(f.cep)),
    cidade: ou(f.cidade),
    uf: ou(f.uf),
    perfil: f.perfil,
    senha: f.senha || undefined,
  };
}
