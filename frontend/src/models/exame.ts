// Espelha backend/VetCareApi/DTOs/Exames.

export type CategoriaExame = 'Laboratorial' | 'Imagem' | 'Microbiologia' | 'Outros';
export type PrioridadeExame = 'Normal' | 'Urgente' | 'Emergencia';
export type StatusExame = 'Solicitado' | 'Concluido' | 'Cancelado';
export type SituacaoParametro = 'Normal' | 'Baixo' | 'Alto' | 'Alterado';
export type FiltroSituacaoExame = 'Aguardando' | 'Concluidos' | 'Alterados' | 'Cancelados';

export type ExameResumo = {
  id: number;
  tipo: string;
  categoria: CategoriaExame;
  prioridade: PrioridadeExame;
  status: StatusExame;
  alterado: boolean;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  animalRaca: string | null;
  veterinarioNome: string;
  dataSolicitacao: string;
  dataResultado: string | null;
};

export type ParametroExame = {
  id: number;
  nome: string;
  resultado: string;
  referencia: string | null;
  situacao: SituacaoParametro;
};

export type ArquivoExame = {
  id: number;
  nomeOriginal: string;
  tipoConteudo: string;
  tamanhoBytes: number;
  dataEnvio: string;
  enviadoPorNome: string;
};

export type Exame = {
  id: number;
  tipo: string;
  categoria: CategoriaExame;
  prioridade: PrioridadeExame;
  status: StatusExame;
  alterado: boolean;
  animalId: number;
  animalNome: string;
  animalEspecie: string;
  animalRaca: string | null;
  animalDataNascimento: string;
  animalAlergias: string | null;
  tutorId: number;
  tutorNome: string;
  prontuarioId: number | null;
  veterinarioSolicitanteId: number;
  veterinarioNome: string;
  veterinarioCrmv: string | null;
  hipoteseDiagnostica: string | null;
  observacoesLaboratorio: string | null;
  dataSolicitacao: string;
  previsaoResultado: string | null;
  dataResultado: string | null;
  resultadoRegistradoPorNome: string | null;
  laudo: string | null;
  parametros: ParametroExame[];
  arquivos: ArquivoExame[];
  interpretacao: string | null;
  dataInterpretacao: string | null;
  interpretadoPorNome: string | null;
  dataCancelamento: string | null;
  motivoCancelamento: string | null;
  canceladoPorNome: string | null;
};

export type SolicitarExameRequest = {
  animalId: number;
  prontuarioId?: number | null;
  tipo: string;
  categoria: CategoriaExame;
  prioridade: PrioridadeExame;
  prazoHoras?: number | null;
  hipoteseDiagnostica?: string | null;
  observacoesLaboratorio?: string | null;
};

export type ParametroExameRequest = Omit<ParametroExame, 'id'>;

export type RegistrarResultadoRequest = {
  laudo: string | null;
  parametros: ParametroExameRequest[];
};

export type IndicadoresExames = {
  totalMes: number;
  aguardando: number;
  concluidosMes: number;
  alteradosMes: number;
};

export const CATEGORIA_ROTULO: Record<CategoriaExame, string> = {
  Laboratorial: 'Laboratorial',
  Imagem: 'Imagem',
  Microbiologia: 'Microbiologia',
  Outros: 'Outros',
};

export const CATEGORIA_ICONE: Record<CategoriaExame, string> = {
  Laboratorial: '🧪',
  Imagem: '📷',
  Microbiologia: '🧫',
  Outros: '➕',
};

export const PRIORIDADE_ROTULO: Record<PrioridadeExame, string> = {
  Normal: 'Normal',
  Urgente: 'Urgente',
  Emergencia: 'Emergência',
};

export const SITUACAO_ROTULO: Record<SituacaoParametro, string> = {
  Normal: 'Normal',
  Baixo: 'Baixo',
  Alto: 'Alto',
  Alterado: 'Alterado',
};

// Exames do protótipo "Solicitar exame", agrupados por categoria. "Outros" aceita nome livre.
export const CATALOGO_EXAMES: Record<
  Exclude<CategoriaExame, 'Outros'>,
  { tipo: string; descricao: string; icone: string }[]
> = {
  Laboratorial: [
    { tipo: 'Hemograma completo', descricao: 'Contagem de células sanguíneas', icone: '🩸' },
    { tipo: 'Bioquímica sérica', descricao: 'Função hepática e renal', icone: '⚗️' },
    { tipo: 'Urinálise completa', descricao: 'Análise de urina completa', icone: '🧪' },
    { tipo: 'Perfil tireoidiano', descricao: 'T3, T4 e TSH', icone: '🧬' },
    { tipo: 'Coagulograma', descricao: 'Avaliação da coagulação', icone: '❤️' },
    { tipo: 'Teste FIV/FeLV', descricao: 'Imunodeficiência e leucemia felina', icone: '💉' },
  ],
  Imagem: [
    { tipo: 'Raio-X', descricao: 'Radiografia simples', icone: '🩻' },
    { tipo: 'Ultrassom abdominal', descricao: 'Avaliação dos órgãos abdominais', icone: '🔊' },
    { tipo: 'Ecocardiograma', descricao: 'Ultrassom do coração', icone: '💓' },
    { tipo: 'Eletrocardiograma', descricao: 'Atividade elétrica do coração', icone: '📈' },
  ],
  Microbiologia: [
    { tipo: 'Cultura e antibiograma', descricao: 'Identificação e sensibilidade', icone: '🧫' },
    { tipo: 'Parasitológico de fezes', descricao: 'Pesquisa de parasitas', icone: '🔬' },
    { tipo: 'Raspado de pele', descricao: 'Pesquisa de ácaros e fungos', icone: '🪶' },
  ],
};

// Linhas sugeridas ao registrar o resultado (protótipo de exames: hemograma). Valores de referência
// para cães adultos, apenas como ponto de partida — o laboratório informa a faixa usada.
export const PARAMETROS_SUGERIDOS: Record<string, { nome: string; referencia: string }[]> = {
  'Hemograma completo': [
    { nome: 'Eritrócitos', referencia: '5,5–8,5 M/µL' },
    { nome: 'Hemoglobina', referencia: '12,0–18,0 g/dL' },
    { nome: 'Hematócrito', referencia: '37–55%' },
    { nome: 'Leucócitos', referencia: '6.000–17.000/µL' },
    { nome: 'Neutrófilos', referencia: '60–77%' },
    { nome: 'Plaquetas', referencia: '200–500 mil/µL' },
  ],
  'Bioquímica sérica': [
    { nome: 'Ureia', referencia: '21–60 mg/dL' },
    { nome: 'Creatinina', referencia: '0,5–1,5 mg/dL' },
    { nome: 'ALT (TGP)', referencia: '10–88 U/L' },
    { nome: 'Fosfatase alcalina', referencia: '20–150 U/L' },
  ],
};

// "Previsão de resultado" do protótipo.
export const PRAZOS_RESULTADO = [
  { horas: 4, rotulo: '4 horas' },
  { horas: 24, rotulo: '24 horas' },
  { horas: 48, rotulo: '48 horas' },
  { horas: 72, rotulo: '72 horas' },
  { horas: 24 * 7, rotulo: '7 dias' },
  { horas: 24 * 15, rotulo: '15 dias' },
];

export const TAMANHO_MAXIMO_ARQUIVO = 10 * 1024 * 1024;
export const TIPOS_ARQUIVO_ACEITOS = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

export const TAMANHOS_EXAME = {
  tipo: 120,
  hipotese: 500,
  observacoes: 1000,
  laudo: 4000,
  interpretacao: 2000,
  motivoCancelamento: 500,
  parametroNome: 100,
  parametroResultado: 60,
  parametroReferencia: 100,
};

// Ícone do exame na lista: o do catálogo, se houver; senão, o da categoria.
export function iconeExame(tipo: string, categoria: CategoriaExame) {
  for (const itens of Object.values(CATALOGO_EXAMES)) {
    const item = itens.find((i) => i.tipo === tipo);
    if (item) return item.icone;
  }
  return CATEGORIA_ICONE[categoria];
}
