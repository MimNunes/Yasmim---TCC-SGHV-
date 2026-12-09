import { z } from 'zod';
import type { Animal, SalvarAnimalRequest } from '../models/animal';
import { hojeIso } from '../utils/formatadores';

const paraNumero = (peso: string) => Number(peso.replace(',', '.'));

// Espelha o SalvarAnimalRequestValidator do back-end (RN01 e RN03).
export const animalSchema = z.object({
  tutorId: z
    .number({ error: 'Selecione o responsável pelo animal.' })
    .int()
    .positive('Selecione o responsável pelo animal.'),
  nome: z.string().trim().min(1, 'Informe o nome do animal.').max(100),
  especie: z.string().trim().min(1, 'Informe a espécie.').max(50),
  raca: z.string().trim().max(80),
  sexo: z.enum(['Macho', 'Femea'], { error: 'Informe o sexo.' }),
  dataNascimento: z
    .string()
    .min(1, 'Informe a data de nascimento.')
    .refine((d) => d <= hojeIso(), 'A data de nascimento não pode estar no futuro.'),
  peso: z
    .string()
    .trim()
    .refine((p) => !p || !Number.isNaN(paraNumero(p)), 'Peso inválido.')
    .refine((p) => !p || paraNumero(p) > 0, 'O peso deve ser maior que zero.')
    .refine((p) => !p || paraNumero(p) <= 2000, 'Peso acima do limite (2.000 kg).'),
  microchip: z.string().trim().max(20),
  alergias: z.string().trim().max(500),
  observacoesClinicas: z.string().trim().max(2000),
});

export type AnimalFormEntrada = z.input<typeof animalSchema>;
export type AnimalForm = z.output<typeof animalSchema>;

export function animalFormVazio(tutorId?: number): Partial<AnimalFormEntrada> {
  return {
    tutorId,
    nome: '',
    especie: '',
    raca: '',
    dataNascimento: '',
    peso: '',
    microchip: '',
    alergias: '',
    observacoesClinicas: '',
  };
}

export function animalParaForm(a: Animal): AnimalFormEntrada {
  return {
    tutorId: a.tutorId,
    nome: a.nome,
    especie: a.especie,
    raca: a.raca ?? '',
    sexo: a.sexo,
    dataNascimento: a.dataNascimento,
    peso: a.peso == null ? '' : String(a.peso).replace('.', ','),
    microchip: a.microchip ?? '',
    alergias: a.alergias ?? '',
    observacoesClinicas: a.observacoesClinicas ?? '',
  };
}

export function formParaRequest(f: AnimalForm): SalvarAnimalRequest {
  const ou = (v: string) => v.trim() || null;
  return {
    tutorId: f.tutorId,
    nome: f.nome,
    especie: f.especie,
    raca: ou(f.raca),
    sexo: f.sexo,
    dataNascimento: f.dataNascimento,
    peso: f.peso ? paraNumero(f.peso) : null,
    microchip: ou(f.microchip),
    alergias: ou(f.alergias),
    observacoesClinicas: ou(f.observacoesClinicas),
  };
}
