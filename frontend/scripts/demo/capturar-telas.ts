// Capturas das telas para o Cap. 5 da monografia (comparação com os protótipos do Cap. 3).
// Rode depois de semear-demo.ts, com a API (banco de demonstração) e o Vite em execução:
//
//   node scripts/demo/capturar-telas.ts
//
// As imagens vão para Latex/imagens/Telas/.

import { mkdirSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';
import { SENHAS_DEMO } from './acessos.ts';

const URL = process.env.DEMO_FRONT ?? 'http://localhost:5173';
const DESTINO = '../Latex/imagens/Telas';

async function entrar(page: Page, acesso: { email: string; senha: string }) {
  await page.goto(`${URL}/login`);
  await page.getByLabel('E-mail').fill(acesso.email);
  await page.getByLabel('Senha').fill(acesso.senha);
  await page.getByRole('button', { name: 'Entrar no Sistema' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}

async function sair(page: Page) {
  await page.getByRole('button', { name: 'MENU' }).click();
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.waitForURL(/\/login/);
}

async function capturar(page: Page, nome: string, paginaInteira = false) {
  await page.waitForLoadState('networkidle');
  // Tira o foco (sem cursor piscando) e espera as animações.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${DESTINO}/${nome}.png`, fullPage: paginaInteira });
  console.log('capturada', nome);
}

async function main() {
  mkdirSync(DESTINO, { recursive: true });
  const navegador = await chromium.launch({ channel: 'chrome' });
  const contexto = await navegador.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  });
  const page = await contexto.newPage();

  await page.goto(`${URL}/login`);
  await capturar(page, 'login');

  await entrar(page, SENHAS_DEMO.administradora);
  await capturar(page, 'tela-inicial');

  await page.goto(`${URL}/cadastros/funcionarios/novo`);
  await capturar(page, 'cadastro-funcionario');

  await page.goto(`${URL}/pesquisa?q=Rex`);
  await page
    .getByRole('button', { name: /Rex\b.*Golden/ })
    .first()
    .click();
  await capturar(page, 'pesquisa');

  await page.goto(`${URL}/exames`);
  await page
    .getByRole('region', { name: 'Lista de exames' })
    .getByRole('listitem')
    .filter({ hasText: 'Hemograma completo' })
    .getByRole('button')
    .first()
    .click();
  await capturar(page, 'exames', true);

  const token = await page.evaluate(
    () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
  );
  const animais = await (
    await page.request.get(`${URL}/api/Animais?busca=Rex`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  const rex = animais.itens.find((a: { nome: string }) => a.nome === 'Rex');

  await page.goto(`${URL}/agenda`);
  await capturar(page, 'agenda');

  await page.goto(`${URL}/cadastros/pacientes/${rex.id}`);
  await capturar(page, 'paciente');

  // Solicitação de exame: só o veterinário (RN07).
  await sair(page);
  await entrar(page, SENHAS_DEMO.veterinario);
  await page.goto(`${URL}/exames/solicitar?animalId=${rex.id}`);
  await capturar(page, 'solicitar-exame');

  // Área do tutor
  await sair(page);
  await entrar(page, SENHAS_DEMO.tutora);
  await capturar(page, 'area-tutor');

  await navegador.close();
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
