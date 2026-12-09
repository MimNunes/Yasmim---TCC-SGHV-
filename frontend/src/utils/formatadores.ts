import { somenteDigitos } from './documentos';

// ---------- Máscaras de digitação (aplicadas a cada tecla) ----------

export function mascaraCpf(valor: string) {
  return somenteDigitos(valor)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function mascaraTelefone(valor: string) {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  // Fixo: (27) 3333-4444 · Celular: (27) 99999-0000
  const corte = d.length === 11 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}-${d.slice(corte)}`;
}

export function mascaraCep(valor: string) {
  return somenteDigitos(valor)
    .slice(0, 8)
    .replace(/(\d{5})(\d)/, '$1-$2');
}

// ---------- Exibição ----------

export const formatarCpf = (cpf: string) => mascaraCpf(cpf);
export const formatarTelefone = (telefone: string) => mascaraTelefone(telefone);
export const formatarCep = (cep: string | null) => (cep ? mascaraCep(cep) : '');

// "AAAA-MM-DD" (DateOnly da API) → "DD/MM/AAAA". Sem new Date(): evita deslocar o dia pelo fuso.
export function formatarData(data: string) {
  const [ano, mes, dia] = data.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

// Data e hora UTC da API ("…Z") → horário de Brasília.
export function formatarDataHora(dataHora: string) {
  return new Date(dataHora).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

// Data de hoje no fuso de Brasília, em "AAAA-MM-DD" (valor de <input type="date">).
export function hojeIso() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function idade(dataNascimento: string) {
  const [ano, mes, dia] = dataNascimento.split('-').map(Number);
  const [anoHoje, mesHoje, diaHoje] = hojeIso().split('-').map(Number);

  let meses = (anoHoje - ano) * 12 + (mesHoje - mes);
  if (diaHoje < dia) meses--;
  if (meses < 1) return 'menos de 1 mês';

  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const partes = [];
  if (anos) partes.push(`${anos} ${anos === 1 ? 'ano' : 'anos'}`);
  if (resto) partes.push(`${resto} ${resto === 1 ? 'mês' : 'meses'}`);
  return partes.join(' e ');
}

export function formatarPeso(peso: number | null) {
  return peso == null ? '' : `${peso.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
}

// ---------- Agenda (horário de Brasília) ----------

const FUSO = 'America/Sao_Paulo';

// Data ("AAAA-MM-DD") e hora ("HH:mm") de um instante UTC, no horário de Brasília.
export function partesBrasilia(iso: string) {
  const d = new Date(iso);
  return {
    data: d.toLocaleDateString('en-CA', { timeZone: FUSO }),
    hora: d.toLocaleTimeString('en-GB', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }),
  };
}

export const formatarHora = (iso: string) => partesBrasilia(iso).hora;

// Só a data (DD/MM/AAAA) de um instante UTC da API, no horário de Brasília.
export const formatarDataDeInstante = (iso: string) => formatarData(partesBrasilia(iso).data);

export function agoraBrasilia() {
  return partesBrasilia(new Date().toISOString());
}

// Soma dias a uma data "AAAA-MM-DD" sem passar por fuso (evita pular ou repetir dias).
export function somarDias(data: string, dias: number) {
  const [ano, mes, dia] = data.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

// "terça-feira, 20 de outubro"
export function formatarDataExtenso(data: string) {
  return new Date(`${data}T12:00:00Z`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

// Soma minutos a "HH:mm" (para mostrar o término previsto no formulário).
export function somarMinutos(hora: string, minutos: number) {
  const [h, m] = hora.split(':').map(Number);
  const total = (h * 60 + m + minutos) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// Dias de hoje (Brasília) até uma data "AAAA-MM-DD"; negativo se já passou. Sem passar pelo fuso.
export function diasAte(data: string) {
  const [a1, m1, d1] = hojeIso().split('-').map(Number);
  const [a2, m2, d2] = data.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}
