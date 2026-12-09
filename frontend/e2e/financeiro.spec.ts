import { expect, type Page, test } from '@playwright/test';
import {
  criarConsulta,
  criarFuncionario,
  criarPaciente,
  criarResponsavel,
  tokenAdmin,
} from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RF08 — financeiro (versão mínima): tabela de preços, cobrança gerada ao encerrar o atendimento (RN15),
// pagamentos parciais com saldo (RN16), desconto só do administrador (RN17), item avulso e recibo.
test.describe.configure({ mode: 'serial' });

function agoraMais(minutos: number) {
  const d = new Date(Date.now() + minutos * 60 * 1000);
  const fuso = { timeZone: 'America/Sao_Paulo' } as const;
  return `${d.toLocaleDateString('en-CA', fuso)}T${d.toLocaleTimeString('en-GB', { ...fuso, hour: '2-digit', minute: '2-digit' })}:00`;
}

const tokenDaPagina = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken);

test.describe('Financeiro', () => {
  const id = sufixo();
  const tutorNome = `Tutor Financeiro ${id}`;
  const paciente = `Bidu Financeiro ${id}`;
  const vet = {
    nome: `Dr. Financeiro ${id}`,
    email: `fin.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  const atendente = {
    nome: `Atendente Financeiro ${id}`,
    email: `fin.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };
  let prontuarioId = 0;
  let tokenVet = '';

  const resumo = (page: Page) => page.getByRole('definition').filter({ hasText: 'R$' });
  const saldo = (page: Page) =>
    page.locator('dl[aria-label="Resumo da cobrança"] div', { hasText: 'Saldo devedor' });

  const abrirCobranca = async (page: Page) => {
    await page.goto(`/financeiro?busca=${encodeURIComponent(tutorNome)}&situacao=Todas`);
    await page.getByRole('table', { name: 'Cobranças' }).getByRole('link').first().click();
    await expect(
      page.getByRole('heading', { name: new RegExp(`Atendimento de ${paciente}`) }),
    ).toBeVisible();
  };

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, tutorNome);
    const animalId = (await criarPaciente(request, token, tutor.id, paciente)).id;
    const veterinarioId = (
      await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' })
    ).id;
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });
    const consulta = await criarConsulta(request, token, {
      animalId,
      veterinarioId,
      dataHora: agoraMais(5),
    });
    const login = await request.post('/api/Auth/login', {
      data: { email: vet.email, senha: vet.senha },
    });
    tokenVet = (await login.json()).accessToken;
    const p = await request.post('/api/Prontuarios', {
      data: { consultaId: consulta.id },
      headers: { Authorization: `Bearer ${tokenVet}` },
    });
    prontuarioId = (await p.json()).id;
  });

  test('administrador define o preço da consulta na tabela de preços', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page
      .getByRole('navigation', { name: 'Módulos do sistema' })
      .getByRole('link', { name: /Financeiro/ })
      .click();
    await expect(page).toHaveURL('/financeiro');
    const indicadores = page.getByRole('region', { name: 'Indicadores financeiros' });
    for (const rotulo of [
      'Cobranças em aberto',
      'Saldo a receber',
      'Recebido hoje',
      'Recebido no mês',
    ])
      await expect(indicadores).toContainText(rotulo);

    await page.getByRole('link', { name: 'Tabela de preços' }).click();
    // O banco é o de desenvolvimento: salva um valor diferente antes, para o 180 sempre ser uma alteração.
    const linha = page
      .getByRole('listitem')
      .filter({ has: page.getByLabel('Preço de Consulta (R$)') });
    for (const valor of ['179,99', '180,00']) {
      await linha.getByLabel('Preço de Consulta (R$)').fill(valor);
      await linha.getByRole('button', { name: 'Salvar' }).click();
      await expect(toast(page)).toContainText(`Consulta: R$ ${valor}.`);
    }
  });

  test('RN15 e RN16: encerrar o atendimento gera a cobrança; atendente recebe em parcelas', async ({
    page,
    request,
  }) => {
    // RN15: o veterinário encerra o atendimento (pela API, o fluxo de tela já é coberto no prontuário).
    const encerrar = await request.post(`/api/Prontuarios/${prontuarioId}/encerrar`, {
      data: { diagnostico: 'Otite externa.' },
      headers: { Authorization: `Bearer ${tokenVet}` },
    });
    expect(encerrar.ok()).toBeTruthy();

    await entrar(page, atendente.email, atendente.senha);
    await abrirCobranca(page);
    await expect(page.getByRole('table', { name: 'Itens da cobrança' })).toContainText('Consulta');
    await expect(saldo(page)).toContainText('R$ 180,00');
    await expect(resumo(page).first()).toBeVisible();

    await test.step('RN17: atendente não concede desconto (tela e API)', async () => {
      await expect(page.getByRole('button', { name: 'Conceder desconto' })).toHaveCount(0);
      const cobrancaId = Number(page.url().split('/').pop());
      const resposta = await page.request.put(`/api/Financeiro/cobrancas/${cobrancaId}/desconto`, {
        data: { valor: 10, motivo: 'Teste' },
        headers: { Authorization: `Bearer ${await tokenDaPagina(page)}` },
      });
      expect(resposta.status()).toBe(403);
    });

    const pagamento = page.getByRole('form', { name: 'Registrar pagamento' });
    await test.step('RN16: valor acima do saldo é recusado', async () => {
      await pagamento.getByLabel(/^Valor/).fill('200');
      await pagamento.getByRole('button', { name: 'Registrar pagamento' }).click();
      await expect(pagamento.getByText(/maior que o saldo devedor/)).toBeVisible();
    });

    await test.step('RN16: pagamento parcial controla o saldo', async () => {
      await pagamento.getByLabel(/^Valor/).fill('100');
      await pagamento.getByLabel(/^Forma de pagamento/).selectOption('Pix');
      await pagamento.getByRole('button', { name: 'Registrar pagamento' }).click();
      await expect(toast(page)).toContainText('Saldo: R$ 80,00.');
      await expect(page.getByRole('list', { name: 'Pagamentos' })).toContainText('Pix');
    });

    await test.step('item avulso entra na cobrança', async () => {
      const item = page.getByRole('form', { name: 'Incluir item' });
      await item.getByLabel('Novo item').fill('Vermífugo');
      await item.getByLabel('Valor (R$)').fill('25');
      await item.getByRole('button', { name: 'Incluir' }).click();
      await expect(toast(page)).toContainText('Item incluído.');
      await expect(saldo(page)).toContainText('R$ 105,00');
    });
  });

  test('RN17: administrador concede desconto; pagamento final quita e gera o recibo', async ({
    page,
  }) => {
    await entrar(page, admin().email, admin().senha);
    await abrirCobranca(page);

    await page.getByRole('button', { name: 'Conceder desconto' }).click();
    const dialogo = page.getByRole('dialog');
    await dialogo.getByLabel(/^Valor do desconto/).fill('5');
    await dialogo.getByLabel(/^Motivo/).fill('Cliente fidelizado.');
    await dialogo.getByRole('button', { name: 'Aplicar desconto' }).click();
    await expect(toast(page)).toContainText('Saldo: R$ 100,00.');
    await expect(page.getByText(/Desconto concedido por Administrador/)).toBeVisible();

    const pagamento = page.getByRole('form', { name: 'Registrar pagamento' });
    await expect(pagamento.getByLabel(/^Valor/)).toHaveValue('100,00'); // saldo sugerido
    await pagamento.getByLabel(/^Forma de pagamento/).selectOption('Dinheiro');
    await pagamento.getByRole('button', { name: 'Registrar pagamento' }).click();
    await expect(toast(page)).toContainText('Cobrança quitada.');
    await expect(page.getByRole('form', { name: 'Registrar pagamento' })).toHaveCount(0);

    await page.getByRole('link', { name: /Recibo/ }).click();
    const recibo = page.getByRole('article', { name: 'Recibo' });
    await expect(recibo).toContainText(`Recebemos de ${tutorNome}`);
    await expect(recibo).toContainText('a quantia de R$ 200,00');
    await expect(recibo).toContainText('Vermífugo');
    await expect(recibo.locator('div', { hasText: /^Saldo devedor/ })).toContainText('R$ 0,00');
  });
});
