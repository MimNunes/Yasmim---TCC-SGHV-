// Espelha backend/VetCareApi/DTOs/Estoque.

export type TipoItemEstoque = 'Medicamento' | 'Insumo';
export type TipoMovimentacao = 'Entrada' | 'Saida';
export type MotivoMovimentacao =
  | 'Compra'
  | 'Doacao'
  | 'Devolucao'
  | 'UsoInterno'
  | 'Perda'
  | 'Vencimento'
  | 'Prescricao'
  | 'Ajuste';
export type FiltroAlertaEstoque = 'AbaixoDoMinimo' | 'Vencendo' | 'Vencidos';

export type ItemEstoqueResumo = {
  id: number;
  nome: string;
  tipo: TipoItemEstoque;
  principioAtivo: string | null;
  concentracao: string | null;
  unidade: string;
  estoqueMinimo: number;
  disponivel: number;
  vencido: number;
  proximaValidade: string | null; // "AAAA-MM-DD"
  lotesVencendo: number;
  ativo: boolean;
  abaixoDoMinimo: boolean;
};

export type LoteEstoque = {
  id: number;
  numero: string;
  validade: string;
  quantidade: number;
  dataEntrada: string;
};

export type ItemEstoque = {
  id: number;
  nome: string;
  tipo: TipoItemEstoque;
  principioAtivo: string | null;
  concentracao: string | null;
  unidade: string;
  estoqueMinimo: number;
  observacoes: string | null;
  ativo: boolean;
  dataCriacao: string;
  disponivel: number;
  vencido: number;
  lotes: LoteEstoque[];
  abaixoDoMinimo: boolean;
};

export type Movimentacao = {
  id: number;
  tipo: TipoMovimentacao;
  motivo: MotivoMovimentacao;
  quantidade: number;
  loteNumero: string;
  loteValidade: string;
  observacao: string | null;
  data: string;
  usuarioNome: string;
};

export type IndicadoresEstoque = {
  itensAtivos: number;
  abaixoDoMinimo: number;
  lotesVencendo: number;
  lotesVencidos: number;
  totalAlertas: number;
};

export type SalvarItemEstoqueRequest = {
  nome: string;
  tipo: TipoItemEstoque;
  principioAtivo: string | null;
  concentracao: string | null;
  unidade: string;
  estoqueMinimo: number;
  observacoes: string | null;
};

export type EntradaEstoqueRequest = {
  lote: string;
  validade: string;
  quantidade: number;
  motivo: MotivoMovimentacao;
  observacao: string | null;
};

export type SaidaEstoqueRequest = {
  loteId: number | null;
  quantidade: number;
  motivo: MotivoMovimentacao;
  observacao: string | null;
};

export const TIPO_ITEM_ROTULO: Record<TipoItemEstoque, string> = {
  Medicamento: 'Medicamento',
  Insumo: 'Insumo',
};

export const MOTIVO_ROTULO: Record<MotivoMovimentacao, string> = {
  Compra: 'Compra',
  Doacao: 'Doação',
  Devolucao: 'Devolução',
  UsoInterno: 'Uso no atendimento',
  Perda: 'Perda ou avaria',
  Vencimento: 'Descarte por vencimento',
  Prescricao: 'Prescrição',
  Ajuste: 'Ajuste de contagem',
};

// Mesmos motivos aceitos pela API (EstoqueService.MotivosDeEntrada/MotivosDeSaida).
export const MOTIVOS_ENTRADA: MotivoMovimentacao[] = ['Compra', 'Doacao', 'Devolucao', 'Ajuste'];
export const MOTIVOS_SAIDA: MotivoMovimentacao[] = ['UsoInterno', 'Perda', 'Vencimento', 'Ajuste'];

export const UNIDADES_SUGERIDAS = [
  'comprimidos',
  'cápsulas',
  'mL',
  'frascos',
  'ampolas',
  'unidades',
  'caixas',
  'pacotes',
];

// Antecedência do alerta de validade (EstoqueMappings.DiasAlertaValidade).
export const DIAS_ALERTA_VALIDADE = 30;

export const TAMANHOS_ESTOQUE = {
  nome: 150,
  principioAtivo: 150,
  concentracao: 50,
  unidade: 30,
  observacoes: 1000,
  lote: 50,
  observacao: 500,
};

export function formatarQuantidade(quantidade: number, unidade?: string) {
  const numero = quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return unidade ? `${numero} ${unidade}` : numero;
}

export const nomeCompleto = (i: Pick<ItemEstoque, 'nome' | 'concentracao'>) =>
  i.concentracao ? `${i.nome} ${i.concentracao}` : i.nome;
