import { expect, type Page } from '@playwright/test';

export const admin = () => ({
  email: process.env.E2E_ADMIN_EMAIL as string,
  senha: process.env.E2E_ADMIN_SENHA as string,
});

// Sufixo único por execução: os testes rodam sobre o banco de desenvolvimento e não podem colidir
// com dados de execuções anteriores (e-mail, CPF e CRMV são únicos).
export const sufixo = () => {
  const agora = new Date();
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${dois(agora.getHours())}h${dois(agora.getMinutes())}m${dois(agora.getSeconds())}`;
};

// CPF válido aleatório (mesmo cálculo de utils/documentos.ts).
export function gerarCpf() {
  const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  for (const n of [10, 11]) {
    const soma = d.reduce((acc, x, i) => acc + x * (n - i), 0);
    const resto = (soma * 10) % 11;
    d.push(resto === 10 ? 0 : resto);
  }
  return d.join('');
}

// O tutor entra direto na área do tutor (destino '/minha-area').
export async function entrar(page: Page, email: string, senha: string, destino = '/') {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar no Sistema' }).click();
  await expect(page).toHaveURL(destino);
}

export async function sair(page: Page) {
  await page.getByRole('button', { name: 'MENU' }).click();
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login/);
}

// Mensagens de erro exibidas abaixo dos campos do formulário.
export const errosDosCampos = (page: Page) => page.locator('form p.text-danger');

// Aviso mais recente: o Sonner o marca com data-front="true". Com vários avisos na tela, ".last()"
// pegaria o mais antigo e o teste falharia de forma intermitente.
export const toast = (page: Page) => page.locator('[data-sonner-toast][data-front="true"]');
