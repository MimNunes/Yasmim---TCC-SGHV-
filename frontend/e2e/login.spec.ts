import { expect, test } from '@playwright/test';
import { admin, entrar, errosDosCampos, sair } from './apoio/utilitarios';

// RF10 — autenticação.
test.describe('Login (RF10)', () => {
  test('rota protegida sem sessão redireciona para o login', async ({ page }) => {
    await page.goto('/cadastros/pacientes');
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await expect(page.getByRole('heading', { name: 'Bem-vindo!' })).toBeVisible();
  });

  test('valida os campos antes de chamar a API', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Entrar no Sistema' }).click();
    await expect(errosDosCampos(page)).toHaveText(['Informe o e-mail.', 'Informe a senha.']);
  });

  test('senha errada mostra a mensagem da API', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(admin().email);
    await page.getByLabel('Senha').fill('SenhaErrada1');
    await page.getByRole('button', { name: 'Entrar no Sistema' }).click();
    await expect(page.getByRole('alert')).toHaveText('E-mail ou senha inválidos.');
  });

  test('entra, volta à página pedida, mantém a sessão e sai', async ({ page }) => {
    await test.step('acessa rota protegida e faz login', async () => {
      await page.goto('/cadastros/pacientes');
      await page.getByLabel('E-mail').fill(admin().email);
      await page.getByLabel('Senha').fill(admin().senha);
      await page.getByRole('button', { name: 'Entrar no Sistema' }).click();
      await expect(page).toHaveURL('/cadastros/pacientes');
    });

    await test.step('a sessão sobrevive ao recarregar a página', async () => {
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Pacientes' })).toBeVisible();
    });

    await test.step('sair limpa a sessão', async () => {
      await sair(page);
      expect(await page.evaluate(() => localStorage.getItem('vetcare_auth_token'))).toBeNull();
    });
  });

  test('token expirado é renovado com um único refresh, mesmo com chamadas simultâneas', async ({
    page,
  }) => {
    await entrar(page, admin().email, admin().senha);

    let refreshes = 0;
    page.on('request', (r) => {
      if (r.url().includes('/Auth/refresh')) refreshes++;
    });

    const refreshAntes = await page.evaluate(() => {
      // Invalida a assinatura do access token, mantendo o payload (o usuário continua "logado").
      const tokens = JSON.parse(localStorage.getItem('vetcare_auth_token') as string);
      tokens.accessToken = `${tokens.accessToken.slice(0, -4)}AAAA`;
      localStorage.setItem('vetcare_auth_token', JSON.stringify(tokens));
      return tokens.refreshToken as string;
    });

    const nomes = await page.evaluate(async () => {
      // Módulo servido pelo Vite dentro do navegador: o caminho só existe lá, por isso não é tipado.
      const modulo = '/src/services/auth.ts';
      const { authService } = (await import(/* @vite-ignore */ modulo)) as {
        authService: { me: () => Promise<{ nome: string }> };
      };
      const respostas = await Promise.all([authService.me(), authService.me(), authService.me()]);
      return respostas.map((u) => u.nome);
    });

    expect(nomes).toHaveLength(3);
    expect(refreshes).toBe(1);
    const refreshDepois = await page.evaluate(
      () => JSON.parse(localStorage.getItem('vetcare_auth_token') as string).refreshToken,
    );
    expect(refreshDepois).not.toBe(refreshAntes); // rotação do refresh token
  });
});
