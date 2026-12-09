// Espelha backend/VetCareApi/DTOs/Funcionarios.
import type { Perfil } from './auth';

export type PerfilFuncionario = Exclude<Perfil, 'Tutor'>;
export type SexoPessoa = 'Feminino' | 'Masculino' | 'NaoInformado';
export type TipoContrato = 'Clt' | 'Pj' | 'Estagio' | 'Temporario' | 'Autonomo';

export const PERFIL_ROTULO: Record<PerfilFuncionario, string> = {
  Administrador: 'Administrador',
  Veterinario: 'Veterinário',
  Atendente: 'Atendente',
};

// Módulos previstos para cada perfil (RF10/RN18). Exibido no lugar das "permissões de acesso" do protótipo.
export const MODULOS_DO_PERFIL: Record<PerfilFuncionario, string[]> = {
  Administrador: ['Agenda', 'Cadastros', 'Estoque', 'Financeiro', 'Relatórios', 'Configurações'],
  Veterinario: [
    'Agenda',
    'Prontuário',
    'Exames',
    'Receituário',
    'Vacinas',
    'Internação',
    'Estoque',
  ],
  Atendente: ['Agenda', 'Cadastros', 'Estoque', 'Financeiro'],
};

export const SEXO_PESSOA_ROTULO: Record<SexoPessoa, string> = {
  Feminino: 'Feminino',
  Masculino: 'Masculino',
  NaoInformado: 'Prefere não informar',
};

export const TIPO_CONTRATO_ROTULO: Record<TipoContrato, string> = {
  Clt: 'CLT',
  Pj: 'PJ',
  Estagio: 'Estágio',
  Temporario: 'Temporário',
  Autonomo: 'Autônomo',
};

export const CARGOS = [
  'Veterinário(a)',
  'Auxiliar veterinário',
  'Atendente',
  'Recepcionista',
  'Gerente',
  'Administrador',
];

export const DEPARTAMENTOS = [
  'Clínica',
  'Cirurgia',
  'Internação',
  'Laboratório',
  'Recepção',
  'Administrativo',
];

export type SalvarFuncionarioRequest = {
  nome: string;
  cpf: string;
  rg?: string | null;
  dataNascimento?: string | null;
  sexo?: SexoPessoa | null;
  cargo: string;
  departamento?: string | null;
  tipoContrato?: TipoContrato | null;
  dataAdmissao: string;
  salario?: number | null;
  cargaHoraria?: number | null;
  crmv?: string | null;
  especialidade?: string | null;
  atendeCirurgia: boolean;
  telefone: string;
  email: string;
  cep?: string | null;
  cidade?: string | null;
  uf?: string | null;
  perfil: PerfilFuncionario;
};

export type CriarFuncionarioRequest = SalvarFuncionarioRequest & { senha: string };

export type FuncionarioResumo = {
  id: number;
  nome: string;
  email: string;
  cargo: string;
  perfil: PerfilFuncionario;
  crmv: string | null;
  especialidade: string | null;
  telefone: string;
  ativo: boolean;
};

export type Funcionario = {
  id: number;
  usuarioId: number;
  nome: string;
  cpf: string;
  rg: string | null;
  dataNascimento: string | null;
  sexo: SexoPessoa | null;
  cargo: string;
  departamento: string | null;
  tipoContrato: TipoContrato | null;
  dataAdmissao: string;
  salario: number | null;
  cargaHoraria: number | null;
  crmv: string | null;
  especialidade: string | null;
  atendeCirurgia: boolean;
  telefone: string;
  email: string;
  cep: string | null;
  cidade: string | null;
  uf: string | null;
  perfil: PerfilFuncionario;
  ativo: boolean;
  dataCriacao: string;
};
