import { expect, type Page, test } from '@playwright/test';
import { criarFuncionario, tokenAdmin } from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RF07 — estoque de medicamentos e insumos: cadastro, entradas por lote, saídas (o lote que vence primeiro
// sai primeiro), alerta de estoque mínimo (RN12), alertas de validade e permissões por perfil (RN18).
test.describe.configure({ mode: 'serial' });

// "AAAA-MM-DD" daqui a N dias, no horário de Brasília.
function dia(n: number) {
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

test.describe('Estoque', () => {
  const id = sufixo();
  const item = `Amoxicilina ${id}`;
  const vet = {
    nome: `Dr. Estoque ${id}`,
    email: `estoque.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  const atendente = {
    nome: `Atendente Estoque ${id}`,
    email: `estoque.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };

  const dialogo = (page: Page) => page.getByRole('dialog');
  const lotes = (page: Page) => page.getByRole('table', { name: 'Lotes' });
  const saldo = (page: Page) => page.getByText(/comprimidos$/).first();

  const abrirItem = async (page: Page) => {
    await page.goto(`/estoque?busca=${encodeURIComponent(item)}`);
    await page.getByRole('link', { name: `${item} 250 mg` }).click();
    await expect(page.getByRole('heading', { name: `${item} 250 mg` })).toBeVisible();
  };

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' });
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });
  });

  test('atendente cadastra o item e registra entradas por lote', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);
    await page
      .getByRole('navigation', { name: 'Módulos do sistema' })
      .getByRole('link', { name: /SuperVet/ })
      .click();
    await expect(page).toHaveURL('/estoque');
    await page.getByRole('link', { name: '+ Novo item' }).click();

    await test.step('validação dos campos obrigatórios', async () => {
      await page.getByRole('button', { name: /Salvar/ }).click();
      await expect(page.getByText('Informe o nome do item.')).toBeVisible();
      await expect(page.getByText(/Informe a unidade de contagem/)).toBeVisible();
    });

    await page.getByLabel(/^Nome/).fill(item);
    await page.getByLabel('Concentração').fill('250 mg');
    await page.getByLabel('Princípio ativo').fill('amoxicilina');
    await page.getByLabel(/^Unidade de contagem/).fill('comprimidos');
    await page.getByLabel(/^Estoque mínimo/).fill('10');
    await page.getByRole('button', { name: /Salvar/ }).click();
    await expect(toast(page)).toContainText('Item cadastrado.');
    await expect(page.getByRole('alert')).toContainText('Sem estoque dentro da validade.');

    await test.step('entrada do lote A1 (vence em 10 dias) e do lote B2', async () => {
      for (const [lote, validade, quantidade] of [
        ['A1', dia(10), '8'],
        ['B2', dia(200), '20'],
      ]) {
        await page.getByRole('button', { name: '+ Registrar entrada' }).click();
        await dialogo(page).getByLabel(/^Lote/).fill(lote);
        await dialogo(page)
          .getByLabel(/^Validade/)
          .fill(validade);
        await dialogo(page)
          .getByLabel(/^Quantidade/)
          .fill(quantidade);
        await dialogo(page).getByRole('button', { name: 'Registrar entrada' }).click();
        await expect(toast(page)).toContainText('Entrada registrada.');
      }
      await expect(saldo(page)).toHaveText('28 comprimidos');
      await expect(lotes(page).getByRole('row', { name: /A1/ })).toContainText('Vence em 10 dias');
      await expect(lotes(page).getByRole('row', { name: /B2/ })).toContainText('Válido');
      // Lote vencendo em 30 dias gera alerta, mas o saldo está acima do mínimo.
      await expect(page.getByRole('alert')).toContainText('1 lote vence nos próximos 30 dias');
    });

    await test.step('mesmo lote com outra validade é recusado', async () => {
      await page.getByRole('button', { name: '+ Registrar entrada' }).click();
      await dialogo(page).getByLabel(/^Lote/).fill('a1');
      await dialogo(page)
        .getByLabel(/^Validade/)
        .fill(dia(11));
      await dialogo(page)
        .getByLabel(/^Quantidade/)
        .fill('1');
      await dialogo(page).getByRole('button', { name: 'Registrar entrada' }).click();
      await expect(toast(page)).toContainText('O lote A1 já está cadastrado com validade');
      await dialogo(page).getByRole('button', { name: 'Voltar' }).click();
    });
  });

  test('filtro de validade e indicadores', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page.goto(`/estoque?busca=${encodeURIComponent(item)}`);
    const linha = page.getByRole('row', { name: new RegExp(item) });

    await page.getByRole('button', { name: 'Vencendo em 30 dias' }).click();
    await expect(linha).toContainText('Vencendo');
    await page.getByRole('button', { name: 'Abaixo do mínimo', exact: true }).click();
    await expect(linha).toHaveCount(0);

    const indicadores = page.getByRole('region', { name: 'Indicadores do estoque' });
    for (const rotulo of ['Itens ativos', 'Abaixo do mínimo', 'Lotes vencendo', 'Lotes vencidos'])
      await expect(indicadores).toContainText(rotulo);
  });

  test('RN12: veterinário registra saídas e recebe o alerta de estoque mínimo', async ({
    page,
  }) => {
    await entrar(page, vet.email, vet.senha);

    await test.step('RN18: veterinário não cadastra itens nem registra entradas', async () => {
      const token = await page.evaluate(
        () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
      );
      const resposta = await page.request.post('/api/Estoque', {
        data: { nome: 'Teste', tipo: 'Insumo', unidade: 'unidades', estoqueMinimo: 0 },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(resposta.status()).toBe(403);
      await abrirItem(page);
      await expect(page.getByRole('button', { name: '+ Registrar entrada' })).toHaveCount(0);
      await expect(page.getByRole('link', { name: /Editar/ })).toHaveCount(0);
    });

    await test.step('saída sem lote consome primeiro o lote que vence antes', async () => {
      await page.getByRole('button', { name: '− Registrar saída' }).click();
      await dialogo(page)
        .getByLabel(/^Quantidade/)
        .fill('10');
      await dialogo(page).getByRole('button', { name: 'Registrar saída' }).click();
      await expect(toast(page)).toContainText('Disponível: 18 comprimidos.');
      // A1 (8) acabou; B2 ficou com 18.
      await expect(lotes(page).getByRole('row', { name: /A1/ })).toHaveCount(0);
      await expect(lotes(page).getByRole('row', { name: /B2/ })).toContainText('18 comprimidos');
    });

    await test.step('saída maior que o disponível é recusada', async () => {
      await page.getByRole('button', { name: '− Registrar saída' }).click();
      await dialogo(page)
        .getByLabel(/^Quantidade/)
        .fill('100');
      await dialogo(page).getByRole('button', { name: 'Registrar saída' }).click();
      await expect(toast(page)).toContainText('Estoque insuficiente');
      await dialogo(page).getByRole('button', { name: 'Voltar' }).click();
    });

    await test.step('RN12: ao atingir o mínimo, o sistema alerta', async () => {
      await page.getByRole('button', { name: '− Registrar saída' }).click();
      await dialogo(page)
        .getByLabel(/^Quantidade/)
        .fill('8');
      await dialogo(page).getByRole('button', { name: 'Registrar saída' }).click();
      await expect(page.getByText(/atingiu o estoque mínimo/)).toBeVisible();
      await expect(page.getByRole('alert')).toContainText('Estoque abaixo do mínimo');
      await expect(saldo(page)).toHaveText('10 comprimidos');
    });

    const movimentacoes = page.getByRole('table', { name: 'Movimentações' });
    // Cabeçalho + 2 entradas + 3 saídas: a saída de 10 virou duas (8 do A1 e 2 do B2).
    await expect(movimentacoes.getByRole('row')).toHaveCount(1 + 5);
    await expect(movimentacoes).toContainText(vet.nome);
  });

  test('item abaixo do mínimo aparece no filtro e no bloco da tela inicial', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    // Selo de alertas no bloco "SuperVet" (RN12).
    await expect(
      page
        .getByRole('navigation', { name: 'Módulos do sistema' })
        .getByRole('link', { name: /alerta/ }),
    ).toBeVisible();

    await page.goto(`/estoque?busca=${encodeURIComponent(item)}&alerta=AbaixoDoMinimo`);
    await expect(page.getByRole('row', { name: new RegExp(item) })).toContainText(
      'Abaixo do mínimo',
    );
  });
});
