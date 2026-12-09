// Espelha backend/VetCareApi/DTOs/Receituarios.
import type { SexoAnimal } from './animal';

export type ItemReceituario = {
  id: number;
  itemEstoqueId: number | null;
  medicamento: string;
  posologia: string;
  quantidadeDispensada: number | null;
  unidade: string | null;
};

export type ReceituarioResumo = {
  id: number;
  prontuarioId: number;
  dataEmissao: string;
  veterinarioNome: string;
  medicamentos: string[];
};

export type Receituario = {
  id: number;
  prontuarioId: number;
  dataEmissao: string;
  orientacoes: string | null;
  veterinarioId: number;
  veterinarioNome: string;
  veterinarioCrmv: string | null;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  animalRaca: string | null;
  animalSexo: SexoAnimal;
  animalDataNascimento: string;
  animalPeso: number | null;
  animalAlergias: string | null;
  tutorId: number;
  tutorNome: string;
  tutorLogradouro: string | null;
  tutorNumero: string | null;
  tutorBairro: string | null;
  tutorCidade: string | null;
  tutorUf: string | null;
  itens: ItemReceituario[];
};

export type ItemReceituarioRequest = {
  itemEstoqueId: number | null;
  medicamento: string | null;
  posologia: string;
  quantidadeDispensada: number | null;
};

export type EmitirReceituarioRequest = {
  prontuarioId: number;
  orientacoes: string | null;
  itens: ItemReceituarioRequest[];
};

export const TAMANHOS_RECEITUARIO = { medicamento: 200, posologia: 1000, orientacoes: 2000 };
