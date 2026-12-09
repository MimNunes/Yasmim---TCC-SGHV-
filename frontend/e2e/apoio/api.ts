import { type APIRequestContext, expect } from '@playwright/test';
import { admin, gerarCpf } from './utilitarios';

// Prepara dados pela API (via proxy do Vite, /api/*) para que cada teste seja independente do
// que já existe no banco de desenvolvimento.

export async function tokenAdmin(request: APIRequestContext) {
  const resposta = await request.post('/api/Auth/login', {
    data: { email: admin().email, senha: admin().senha },
  });
  expect(resposta.ok()).toBeTruthy();
  return (await resposta.json()).accessToken as string;
}

async function post<T>(request: APIRequestContext, token: string, caminho: string, data: object) {
  const resposta = await request.post(`/api${caminho}`, {
    data,
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(resposta.status(), await resposta.text()).toBe(201);
  return (await resposta.json()) as T;
}

export async function obter<T>(request: APIRequestContext, token: string, caminho: string) {
  const resposta = await request.get(`/api${caminho}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(resposta.ok()).toBeTruthy();
  return (await resposta.json()) as T;
}

export const criarResponsavel = (
  request: APIRequestContext,
  token: string,
  nome: string,
  email?: string,
) =>
  post<{ id: number; nome: string; cpf: string }>(request, token, '/Tutores', {
    nome,
    cpf: gerarCpf(),
    telefone: '27999990000',
    email,
    cidade: 'Serra',
    uf: 'ES',
  });

export const criarPaciente = (
  request: APIRequestContext,
  token: string,
  tutorId: number,
  nome: string,
) =>
  post<{ id: number; nome: string }>(request, token, '/Animais', {
    tutorId,
    nome,
    especie: 'Canina',
    raca: 'Golden Retriever',
    sexo: 'Macho',
    dataNascimento: '2023-03-12',
    peso: 28.4,
    alergias: 'Dipirona',
  });

export const criarFuncionario = (
  request: APIRequestContext,
  token: string,
  dados: { nome: string; email: string; senha: string; perfil: 'Veterinario' | 'Atendente' },
) =>
  post<{ id: number }>(request, token, '/Funcionarios', {
    ...dados,
    cpf: gerarCpf(),
    cargo: dados.perfil === 'Veterinario' ? 'Veterinário(a)' : 'Atendente',
    dataAdmissao: '2024-01-15',
    telefone: '27988880000',
    especialidade: dados.perfil === 'Veterinario' ? 'Ortopedia' : null,
    crmv:
      dados.perfil === 'Veterinario'
        ? `CRMV-ES ${Math.floor(10000 + Math.random() * 89999)}`
        : null,
  });

// dataHora: "AAAA-MM-DDTHH:mm:00" (horário de Brasília) ou ISO com "Z".
export const criarConsulta = (
  request: APIRequestContext,
  token: string,
  dados: { animalId: number; veterinarioId: number; dataHora: string; duracaoMinutos?: number },
) => post<{ id: number }>(request, token, '/Consultas', { tipo: 'Consulta', ...dados });

// Data de amanhã no horário de Brasília ("AAAA-MM-DD").
export function amanhaBrasilia() {
  const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return amanha.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}
