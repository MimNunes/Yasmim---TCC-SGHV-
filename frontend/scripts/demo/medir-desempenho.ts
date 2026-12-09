// RNF01 (resposta em até 3 s): medição local, no banco de demonstração.
//
//   node scripts/demo/medir-desempenho.ts
//
// Mede (1) o tempo de resposta da API, direto (sem o proxy do Vite), e (2) o tempo até a tela
// ficar pronta no navegador (da navegação ao término da última requisição da tela).

import { chromium } from '@playwright/test';
import { SENHAS_DEMO } from './acessos.ts';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // certificado de desenvolvimento do ASP.NET Core

const API = 'https://localhost:7285';
const FRONT = 'http://localhost:5173';
const REPETICOES_API = 30;
const REPETICOES_TELA = 5;

function resumo(tempos: number[]) {
  const ordenados = [...tempos].sort((a, b) => a - b);
  const media = tempos.reduce((a, b) => a + b, 0) / tempos.length;
  const p95 = ordenados[Math.ceil(0.95 * ordenados.length) - 1];
  return { media: Math.round(media), p95: Math.round(p95), max: Math.round(ordenados.at(-1) ?? 0) };
}

async function main() {
  const { email, senha } = SENHAS_DEMO.administradora;
  const login = await fetch(`${API}/Auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha }),
  });
  const { accessToken } = (await login.json()) as { accessToken: string };
  const auth = { Authorization: `Bearer ${accessToken}` };
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

  const endpoints: [string, string][] = [
    ['Login', ''],
    ['Indicadores da tela inicial', '/Painel/indicadores'],
    ['Lista de pacientes (busca)', '/Animais?busca=Rex'],
    ['Agenda do dia', `/Consultas?inicio=${hoje}T00:00:00&fim=${hoje}T23:59:00`],
    ['Lista de exames', '/Exames'],
    ['Estoque', '/Estoque'],
    ['Cobranças', '/Financeiro/cobrancas'],
  ];

  console.log('API (ms)            média   p95   máx');
  for (const [nome, caminho] of endpoints) {
    const tempos: number[] = [];
    for (let i = 0; i < REPETICOES_API + 1; i++) {
      const inicio = performance.now();
      const resposta = caminho
        ? await fetch(`${API}${caminho}`, { headers: auth })
        : await fetch(`${API}/Auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha }),
          });
      await resposta.arrayBuffer();
      if (!resposta.ok) throw new Error(`${nome}: ${resposta.status}`);
      if (i > 0) tempos.push(performance.now() - inicio); // a 1ª aquece o cache
    }
    const r = resumo(tempos);
    console.log(
      `${nome.padEnd(30)} ${String(r.media).padStart(5)} ${String(r.p95).padStart(5)} ${String(r.max).padStart(5)}`,
    );
  }

  const navegador = await chromium.launch({ channel: 'chrome' });
  const page = await navegador.newPage();
  await page.goto(`${FRONT}/login`);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar no Sistema' }).click();
  await page.waitForURL(`${FRONT}/`);

  const telas: [string, string][] = [
    ['Tela inicial', '/'],
    ['Pesquisa', '/pesquisa?q=Rex'],
    ['Agenda', '/agenda'],
    ['Exames', '/exames'],
    ['Financeiro', '/financeiro'],
  ];
  console.log('\nTela (ms)           média   p95   máx');
  for (const [nome, caminho] of telas) {
    const tempos: number[] = [];
    for (let i = 0; i < REPETICOES_TELA + 1; i++) {
      // Fim = término da última requisição da tela; o "networkidle" só confirma que não há mais
      // nenhuma (ele espera 500 ms de silêncio, que não entram na medida).
      let fim = 0;
      const aoTerminar = () => {
        fim = performance.now();
      };
      page.on('requestfinished', aoTerminar);
      const inicio = performance.now();
      await page.goto(`${FRONT}${caminho}`, { waitUntil: 'networkidle' });
      page.off('requestfinished', aoTerminar);
      if (i > 0) tempos.push(fim - inicio);
    }
    const r = resumo(tempos);
    console.log(
      `${nome.padEnd(30)} ${String(r.media).padStart(5)} ${String(r.p95).padStart(5)} ${String(r.max).padStart(5)}`,
    );
  }
  await navegador.close();
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
