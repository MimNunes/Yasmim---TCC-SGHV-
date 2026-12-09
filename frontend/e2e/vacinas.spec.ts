import { expect, type Page, test } from '@playwright/test';
import { criarFuncionario, criarPaciente, criarResponsavel, tokenAdmin } from './apoio/api';
import { entrar, sufixo, toast } from './apoio/utilitarios';

// RF13 — carteira de vacinação (RN20) e reforços a vencer em 30 dias (RN21, alerta na tela).
test.describe.configure({ mode: 'serial' });

// "AAAA-MM-DD" daqui a N dias (negativo = passado), no horário de Brasília.
function dia(n: number) {
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

test.describe('Vacinas', () => {
  const id = sufixo();
  const paciente = `Luna Vacina ${id}`;
  const vet = {
    nome: `Dr. Vacina ${id}`,
    email: `vacina.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  const atendente = {
    nome: `Atendente Vacina ${id}`,
    email: `vacina.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };
  let animalId = 0;

  const carteira = (page: Page) => page.getByRole('table', { name: 'Carteira de vacinação' });
  const dialogo = (page: Page) => page.getByRole('dialog');

  const registrar = async (
    page: Page,
    vacina: string,
    aplicacao: string,
    lote: string,
    reforco: string,
  ) => {
    await page.getByRole('button', { name: '+ Registrar vacina' }).click();
    await dialogo(page)
      .getByLabel(/^Imunobiológico/)
      .fill(vacina);
    await dialogo(page)
      .getByLabel(/^Data de aplicação/)
      .fill(aplicacao);
    await dialogo(page).getByLabel(/^Lote/).fill(lote);
    await dialogo(page)
      .getByLabel(/^Reforço previsto/)
      .fill(reforco);
    await dialogo(page).getByRole('button', { name: 'Registrar' }).click();
    await expect(toast(page)).toContainText(`${vacina} registrada.`);
  };

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, `Tutor Vacina ${id}`);
    animalId = (await criarPaciente(request, token, tutor.id, paciente)).id;
    await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' });
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });
  });

  test('RN20: veterinário registra vacinas na carteira do paciente', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto(`/cadastros/pacientes/${animalId}`);
    await expect(page.getByText('Nenhuma vacina registrada.')).toBeVisible();

    await test.step('validação: campos obrigatórios e reforço depois da aplicação', async () => {
      await page.getByRole('button', { name: '+ Registrar vacina' }).click();
      await dialogo(page)
        .getByLabel(/^Reforço previsto/)
        .fill(dia(-400));
      await dialogo(page).getByRole('button', { name: 'Registrar' }).click();
      await expect(dialogo(page).getByText(/Informe o imunobiológico/)).toBeVisible();
      await expect(dialogo(page).getByText('Informe o lote da vacina.')).toBeVisible();
      await expect(
        dialogo(page).getByText('O reforço deve ser depois da data de aplicação.'),
      ).toBeVisible();
      await dialogo(page).getByRole('button', { name: 'Voltar' }).click();
    });

    await registrar(page, 'Antirrábica', dia(-345), 'AR123', dia(20));
    await registrar(page, 'V10 (polivalente canina)', dia(-30), 'V10X', dia(335));

    await expect(carteira(page).getByRole('row', { name: /Antirrábica/ })).toContainText(
      'Vence em 20 dias',
    );
    await expect(carteira(page).getByRole('row', { name: /V10/ })).toContainText('Em dia');
    await expect(carteira(page)).toContainText(vet.nome);
  });

  test('RN21: atendente vê os reforços a vencer em 30 dias', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);

    await test.step('registrar vacina é do veterinário (tela e API)', async () => {
      await page.goto(`/cadastros/pacientes/${animalId}`);
      await expect(carteira(page)).toContainText('Antirrábica');
      await expect(page.getByRole('button', { name: '+ Registrar vacina' })).toHaveCount(0);
      const token = await page.evaluate(
        () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
      );
      const resposta = await page.request.post('/api/Vacinacoes', {
        data: {
          animalId,
          imunobiologico: 'X',
          dataAplicacao: dia(0),
          lote: 'X',
          dataReforco: dia(10),
        },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(resposta.status()).toBe(403);
    });

    await page.getByRole('button', { name: 'MENU' }).click();
    await page.getByRole('link', { name: 'Vacinas (reforços)' }).click();
    const linha = page.getByRole('row', { name: new RegExp(paciente) });
    await expect(linha).toHaveCount(1); // só a antirrábica; a V10 vence daqui a 335 dias
    await expect(linha).toContainText('Antirrábica');
    await expect(linha).toContainText('Vence em 20 dias');
    await expect(linha).toContainText(`Tutor Vacina ${id}`);

    await page.getByLabel('Vencendo nos próximos').selectOption('7');
    await expect(page.getByRole('row', { name: new RegExp(paciente) })).toHaveCount(0);
  });

  test('nova dose aplicada tira o reforço da lista de pendentes', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto(`/cadastros/pacientes/${animalId}`);
    await registrar(page, 'Antirrábica', dia(0), 'AR456', dia(365));

    const doses = carteira(page).getByRole('row', { name: /Antirrábica/ });
    await expect(doses).toHaveCount(2);
    await expect(doses.filter({ hasText: 'AR123' })).toContainText('Reforço aplicado');

    await page.goto('/vacinas');
    await expect(page.getByRole('row', { name: new RegExp(paciente) })).toHaveCount(0);
  });
});
