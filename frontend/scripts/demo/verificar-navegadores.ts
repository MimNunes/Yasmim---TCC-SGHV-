// RNF04: abre as principais telas no Edge e no Firefox (o Chrome já é coberto pelos testes E2E).
// O Firefox exige 'pnpm exec playwright install firefox'.
//
//   node scripts/demo/verificar-navegadores.ts

import { chromium, firefox } from '@playwright/test';
import { SENHAS_DEMO } from './acessos.ts';

const FRONT = 'http://localhost:5173';
for (const [nome, abrir] of [
  ['Edge', () => chromium.launch({ channel: 'msedge' })],
  ['Firefox', () => firefox.launch()],
] as const) {
  try {
    const b = await abrir();
    const p = await b.newPage();
    const erros: string[] = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`${FRONT}/login`);
    await p.getByLabel('E-mail').fill(SENHAS_DEMO.administradora.email);
    await p.getByLabel('Senha').fill(SENHAS_DEMO.administradora.senha);
    await p.getByRole('button', { name: 'Entrar no Sistema' }).click();
    await p.waitForURL(`${FRONT}/`);
    for (const c of [
      '/pesquisa?q=Rex',
      '/agenda',
      '/exames',
      '/estoque',
      '/financeiro',
      '/internacoes',
      '/vacinas',
    ]) {
      await p.goto(`${FRONT}${c}`, { waitUntil: 'networkidle' });
    }
    console.log(nome, 'ok', b.version(), 'erros:', erros.length);
    await b.close();
  } catch (e) {
    console.log(nome, 'falhou:', (e as Error).message.split('\n')[0]);
  }
}
