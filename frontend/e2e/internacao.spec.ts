import { expect, type Page, test } from '@playwright/test';
import { criarFuncionario, criarPaciente, criarResponsavel, tokenAdmin } from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RF05 — internações e leitos: leito livre antes de internar (RN10), status do tratamento e alta médica
// com veterinário e data de saída (RN11).
test.describe.configure({ mode: 'serial' });

test.describe('Internação', () => {
  const id = sufixo();
  const pacienteA = `Rex Internado ${id}`;
  const pacienteB = `Mel Internada ${id}`;
  const leitoA = `Canil A ${id}`;
  const leitoB = `Canil B ${id}`;
  const vet = {
    nome: `Dr. Internação ${id}`,
    email: `intern.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  let animalA = 0;
  let animalB = 0;
  let leitoAId = 0;
  let leitoBId = 0;

  const leito = (page: Page, nome: string) => page.getByRole('listitem', { name: `Leito ${nome}` });
  const tokenDaPagina = (page: Page) =>
    page.evaluate(() => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken);

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, `Tutor Internação ${id}`);
    animalA = (await criarPaciente(request, token, tutor.id, pacienteA)).id;
    animalB = (await criarPaciente(request, token, tutor.id, pacienteB)).id;
    await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' });
    for (const nome of [leitoA, leitoB]) {
      const r = await request.post('/api/Leitos', {
        data: { identificacao: nome },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(r.status()).toBe(201);
      const criado = await r.json();
      if (nome === leitoA) leitoAId = criado.id;
      else leitoBId = criado.id;
    }
  });

  test('administrador cadastra leitos; o bloco e o indicador da tela inicial funcionam', async ({
    page,
  }) => {
    await entrar(page, admin().email, admin().senha);
    const indicadores = page.getByRole('region', { name: 'Indicadores' });
    await expect(indicadores).toContainText('Internações');
    await expect(indicadores).not.toContainText('em breve');

    await page
      .getByRole('navigation', { name: 'Módulos do sistema' })
      .getByRole('link', { name: /Internação/ })
      .click();
    await expect(page).toHaveURL('/internacoes');
    await expect(leito(page, leitoA)).toContainText('Livre');

    await test.step('cadastro de leito e recusa de identificação repetida', async () => {
      await page.getByLabel('Novo leito').fill(`Canil C ${id}`);
      await page.getByRole('button', { name: 'Cadastrar leito' }).click();
      await expect(toast(page)).toContainText(`Leito Canil C ${id} cadastrado.`);
      // O formulário se limpa após o cadastro; digitar antes disso perderia o texto.
      await expect(page.getByLabel('Novo leito')).toHaveValue('');
      await page.getByLabel('Novo leito').fill(leitoA);
      await page.getByRole('button', { name: 'Cadastrar leito' }).click();
      await expect(page.getByText(`Já existe um leito "${leitoA}".`)).toBeVisible();
    });

    await test.step('internar é do veterinário (tela e API)', async () => {
      await expect(page.getByRole('button', { name: '+ Internar paciente' })).toHaveCount(0);
      const resposta = await page.request.post('/api/Internacoes', {
        data: { animalId: animalA, leitoId: leitoAId, motivo: 'Teste', status: 'EmObservacao' },
        headers: { Authorization: `Bearer ${await tokenDaPagina(page)}` },
      });
      expect(resposta.status()).toBe(403);
    });
  });

  test('RN10: veterinário interna em leito livre; o leito passa a ocupado', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto('/internacoes');
    await page.getByRole('button', { name: '+ Internar paciente' }).click();
    const dialogo = page.getByRole('dialog');

    await test.step('validação: paciente, leito e motivo', async () => {
      await dialogo.getByRole('button', { name: 'Internar' }).click();
      await expect(dialogo.getByText('Selecione o paciente.')).toBeVisible();
      await expect(dialogo.getByText('Escolha o leito.')).toBeVisible();
      await expect(dialogo.getByText('Informe o motivo da internação.')).toBeVisible();
    });

    await dialogo.getByLabel(/^Paciente/).fill(pacienteA);
    await dialogo
      .getByRole('list', { name: 'Pacientes encontrados' })
      .getByRole('button', { name: new RegExp(pacienteA) })
      .click();
    await dialogo.getByLabel(/^Leito/).selectOption({ label: leitoA });
    await dialogo.getByLabel(/^Motivo da internação/).fill('Pós-operatório de fratura.');
    await dialogo.getByRole('button', { name: 'Internar' }).click();

    await expect(toast(page)).toContainText(`${pacienteA} internado(a) no leito ${leitoA}.`);
    await expect(page.getByRole('heading', { name: `Internação — ${pacienteA}` })).toBeVisible();
    await expect(page.getByLabel('Status do tratamento')).toHaveValue('EmObservacao');

    await test.step('status do tratamento', async () => {
      await page.getByLabel('Status do tratamento').selectOption('Grave');
      await expect(toast(page)).toContainText('Status: Grave.');
    });

    await test.step('RN10: leito ocupado e paciente já internado são recusados (API)', async () => {
      const token = await tokenDaPagina(page);
      const outroNoMesmoLeito = await page.request.post('/api/Internacoes', {
        data: { animalId: animalB, leitoId: leitoAId, motivo: 'Teste', status: 'EmObservacao' },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(outroNoMesmoLeito.status()).toBe(409);
      expect((await outroNoMesmoLeito.json()).detail).toContain(`está ocupado por ${pacienteA}`);
      const mesmoPaciente = await page.request.post('/api/Internacoes', {
        data: { animalId: animalA, leitoId: leitoBId, motivo: 'Teste', status: 'EmObservacao' },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(mesmoPaciente.status()).toBe(409);
    });

    await page.goto('/internacoes');
    await expect(leito(page, leitoA)).toContainText(`Ocupado: ${pacienteA}`);
    await expect(page.getByRole('list', { name: 'Internados' })).toContainText(pacienteA);
  });

  test('RN11: alta médica registra o veterinário e a data de saída e libera o leito', async ({
    page,
  }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto('/internacoes');
    await page
      .getByRole('list', { name: 'Internados' })
      .getByRole('link', { name: pacienteA })
      .click();

    await page.getByRole('button', { name: 'Dar alta' }).click();
    const dialogo = page.getByRole('dialog');
    await dialogo.getByRole('button', { name: 'Registrar alta' }).click();
    await expect(dialogo.getByText(/Descreva a alta médica/)).toBeVisible();
    await dialogo.getByLabel(/^Resumo da alta/).fill('Recuperado. Repouso por 15 dias e retorno.');
    await dialogo.getByRole('button', { name: 'Registrar alta' }).click();

    await expect(toast(page)).toContainText(`Alta registrada. O leito ${leitoA} está livre.`);
    const alta = page.locator('section', {
      has: page.getByRole('heading', { name: 'Alta médica' }),
    });
    await expect(alta).toContainText(vet.nome);
    await expect(alta).toContainText('Recuperado. Repouso por 15 dias');
    await expect(page.getByRole('button', { name: 'Dar alta' })).toHaveCount(0);

    await page.goto('/internacoes');
    await expect(leito(page, leitoA)).toContainText('Livre');
  });
});
