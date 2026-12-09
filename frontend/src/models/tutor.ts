// Espelha backend/VetCareApi/DTOs/Tutores. Na interface, o tutor é chamado de "Responsável".
import type { AnimalResumo } from './animal';

export type SalvarTutorRequest = {
  nome: string;
  cpf: string;
  telefone: string;
  email?: string | null;
  cep?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
};

export type TutorResumo = {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string | null;
  cidade: string | null;
  uf: string | null;
  ativo: boolean;
  quantidadeAnimais: number;
};

export type Tutor = {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  ativo: boolean;
  dataCriacao: string;
  animais: AnimalResumo[];
  // Área do tutor: o responsável tem login (o e-mail do cadastro).
  possuiAcesso: boolean;
  // LGPD: data da anonimização dos dados pessoais (cadastro que não identifica mais o titular).
  dataAnonimizacao: string | null;
};
