// Espelha backend/VetCareApi/DTOs/Financeiro.
import type { TipoConsulta } from './consulta';

export type FormaPagamento = 'Dinheiro' | 'Pix' | 'CartaoDebito' | 'CartaoCredito';
export type FiltroSituacaoCobranca = 'EmAberto' | 'Quitadas';

export type PrecoAtendimento = { tipoConsulta: TipoConsulta; valor: number };

export type CobrancaResumo = {
  id: number;
  descricao: string;
  tutorId: number;
  tutorNome: string;
  animalNome: string | null;
  dataCriacao: string;
  bruto: number;
  desconto: number;
  pago: number;
  total: number;
  saldo: number;
  quitada: boolean;
};

export type ItemCobranca = {
  id: number;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
  subtotal: number;
};

export type Pagamento = {
  id: number;
  valor: number;
  forma: FormaPagamento;
  data: string;
  registradoPorNome: string;
};

export type Cobranca = {
  id: number;
  descricao: string;
  tutorId: number;
  tutorNome: string;
  tutorCpf: string;
  animalId: number | null;
  animalNome: string | null;
  prontuarioId: number | null;
  dataCriacao: string;
  desconto: number;
  motivoDesconto: string | null;
  descontoConcedidoPorNome: string | null;
  itens: ItemCobranca[];
  pagamentos: Pagamento[];
  bruto: number;
  total: number;
  pago: number;
  saldo: number;
  quitada: boolean;
};

export type IndicadoresFinanceiro = {
  cobrancasEmAberto: number;
  saldoEmAberto: number;
  recebidoHoje: number;
  recebidoMes: number;
};

export type ItemCobrancaRequest = { descricao: string; quantidade: number; valorUnitario: number };

export type CriarCobrancaRequest = {
  tutorId: number;
  animalId: number | null;
  descricao: string;
  itens: ItemCobrancaRequest[];
};

export const FORMA_PAGAMENTO_ROTULO: Record<FormaPagamento, string> = {
  Dinheiro: 'Dinheiro',
  Pix: 'Pix',
  CartaoDebito: 'Cartão de débito',
  CartaoCredito: 'Cartão de crédito',
};

export const FORMAS_PAGAMENTO = Object.keys(FORMA_PAGAMENTO_ROTULO) as FormaPagamento[];

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatarMoeda = (valor: number) => moeda.format(valor);

// "150,5" ou "1.250,50" (pt-BR); sem vírgula, o ponto é decimal.
export function paraValor(texto: string) {
  const v = texto.trim().replace(/^R\$\s*/, '');
  return Number(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v);
}
