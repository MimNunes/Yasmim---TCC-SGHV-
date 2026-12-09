// Espelha backend/VetCareApi/DTOs/Animais. Na interface, o animal é chamado de "Paciente".

export type SexoAnimal = 'Macho' | 'Femea';

export const SEXO_ROTULO: Record<SexoAnimal, string> = { Macho: 'Macho', Femea: 'Fêmea' };

// Sugestões do campo espécie (texto livre no back-end).
export const ESPECIES_SUGERIDAS = [
  'Canina',
  'Felina',
  'Ave',
  'Roedor',
  'Réptil',
  'Equina',
  'Bovina',
];

export type SalvarAnimalRequest = {
  tutorId: number;
  nome: string;
  especie: string;
  raca?: string | null;
  sexo: SexoAnimal;
  dataNascimento: string; // AAAA-MM-DD
  peso?: number | null;
  microchip?: string | null;
  alergias?: string | null;
  observacoesClinicas?: string | null;
};

export type AnimalResumo = {
  id: number;
  nome: string;
  especie: string;
  raca: string | null;
  sexo: SexoAnimal;
  dataNascimento: string;
  ativo: boolean;
  tutorId: number;
  tutorNome: string;
};

export type Animal = {
  id: number;
  nome: string;
  especie: string;
  raca: string | null;
  sexo: SexoAnimal;
  dataNascimento: string;
  peso: number | null;
  microchip: string | null;
  alergias: string | null;
  observacoesClinicas: string | null;
  ativo: boolean;
  dataCriacao: string;
  tutorId: number;
  tutorNome: string;
  tutorTelefone: string;
};
