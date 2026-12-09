// Espelha backend/VetCareApi/DTOs/Vacinacoes.

export type Vacinacao = {
  id: number;
  animalId: number;
  imunobiologico: string;
  dataAplicacao: string; // "AAAA-MM-DD"
  lote: string;
  dataReforco: string;
  observacoes: string | null;
  veterinarioNome: string;
  reforcoAplicado: boolean;
};

export type ReforcoPendente = {
  vacinacaoId: number;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  tutorId: number;
  tutorNome: string;
  tutorTelefone: string;
  imunobiologico: string;
  dataAplicacao: string;
  dataReforco: string;
};

export type RegistrarVacinacaoRequest = {
  animalId: number;
  imunobiologico: string;
  dataAplicacao: string;
  lote: string;
  dataReforco: string;
  observacoes: string | null;
};

// RN21: antecedência do alerta de reforço.
export const DIAS_ALERTA_REFORCO = 30;

export const VACINAS_SUGERIDAS = [
  'Antirrábica',
  'V8 (polivalente canina)',
  'V10 (polivalente canina)',
  'Gripe canina (tosse dos canis)',
  'Giárdia',
  'Leishmaniose',
  'V4 (quádrupla felina)',
  'V5 (quíntupla felina)',
  'FeLV (leucemia felina)',
];

export const TAMANHOS_VACINA = { imunobiologico: 150, lote: 50, observacoes: 500 };
