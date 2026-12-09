import { expect, type Page, test } from '@playwright/test';
import {
  amanhaBrasilia,
  criarConsulta,
  criarFuncionario,
  criarPaciente,
  criarResponsavel,
  obter,
  tokenAdmin,
} from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RF03 — agenda de consultas. RN04 (conflito), RN05 (2 h de antecedência), RN06 (motivo do cancelamento).
test.describe.configure({ mode: 'serial' });

test.describe('Agenda de consultas', () => {
  const id = sufixo();
  const paciente = `Thor Agenda ${id}`;
  const vetNome = `Dra. Agenda ${id}`;
  const dia = amanhaBrasilia();
  let animalId = 0;
  let veterinarioId = 0;

  // Card da consulta na agenda do dia, localizado pelo horário de INÍCIO exato
  // (o card das 10:00 também contém "até 10:30").
  const cartao = (page: Page, hora: string) =>
    page
      .getByRole('list', { name: 'Consultas do dia' })
      .getByRole('listitem')
      .filter({ has: page.getByText(hora, { exact: true }) });

  const abrirAgendaDoDia = (page: Page, canceladas = false) =>
    page.goto(
      `/agenda?data=${dia}&veterinarioId=${veterinarioId}${canceladas ? '&canceladas=true' : ''}`,
    );

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, `Tutor Agenda ${id}`);
    animalId = (await criarPaciente(request, token, tutor.id, paciente)).id;
    veterinarioId = (
      await criarFuncionario(request, token, {
        nome: vetNome,
        email: `agenda.${id}@vetcare.dev`,
        senha: 'Vet2026abc',
        perfil: 'Veterinario',
      })
    ).id;
  });

  test.beforeEach(async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
  });

  test('agenda com a duração padrão de 30 minutos', async ({ page }) => {
    await page.goto(`/agenda/nova?animalId=${animalId}`);
    await expect(page.locator('form section').first()).toContainText(paciente);

    await page.getByLabel(/^Veterinário/).selectOption({ label: `${vetNome} — Ortopedia` });
    await page.getByLabel(/^Data/).fill(dia);
    await page.getByLabel(/^Horário/).fill('10:00');
    await expect(page.getByLabel('Duração')).toHaveValue('30');
    await expect(page.getByText('Término previsto').locator('..')).toContainText('10:30');
    await page.getByLabel('Motivo').fill('Vacina anual');
    await page.getByRole('button', { name: /Agendar consulta/ }).click();

    await expect(toast(page)).toContainText('Consulta agendada.');
    await expect(page).toHaveURL(
      new RegExp(`/agenda\\?data=${dia}&veterinarioId=${veterinarioId}`),
    );
    await expect(cartao(page, '10:00')).toContainText('até 10:30 · 30 min');
    await expect(cartao(page, '10:00')).toContainText(paciente);
  });

  test('RN04: bloqueia horário sobreposto; outra duração pode ser escolhida', async ({ page }) => {
    await page.goto(`/agenda/nova?animalId=${animalId}&veterinarioId=${veterinarioId}&data=${dia}`);

    await test.step('10:15 sobrepõe a consulta das 10:00–10:30', async () => {
      await page.getByLabel(/^Horário/).fill('10:15');
      await page.getByRole('button', { name: /Agendar consulta/ }).click();
      await expect(
        page.getByText(/já tem uma consulta nesse horário \(10:00 às 10:30\)/),
      ).toBeVisible();
    });

    await test.step('10:30 com 60 minutos (encostado na anterior) é aceito', async () => {
      await page.getByLabel(/^Horário/).fill('10:30');
      await page.getByLabel('Duração').selectOption('60');
      await expect(page.getByText('Término previsto').locator('..')).toContainText('11:30');
      await page.getByRole('button', { name: /Agendar consulta/ }).click();
      await expect(cartao(page, '10:30')).toContainText('até 11:30 · 60 min');
    });

    await test.step('11:00 cai dentro da consulta de 60 minutos', async () => {
      await page.goto(
        `/agenda/nova?animalId=${animalId}&veterinarioId=${veterinarioId}&data=${dia}`,
      );
      await page.getByLabel(/^Horário/).fill('11:00');
      await page.getByRole('button', { name: /Agendar consulta/ }).click();
      await expect(page.getByText(/\(10:30 às 11:30\)/)).toBeVisible();
    });
  });

  test('confirmar e reagendar', async ({ page }) => {
    await abrirAgendaDoDia(page);

    await test.step('confirmar', async () => {
      await cartao(page, '10:00').getByRole('button', { name: 'Confirmar' }).click();
      await expect(cartao(page, '10:00')).toContainText('Confirmada');
    });

    await test.step('reagendar para 14:00 volta a "Agendada"', async () => {
      await cartao(page, '10:00').getByRole('link', { name: 'Reagendar' }).click();
      await expect(page.getByRole('heading', { name: 'Reagendar consulta' })).toBeVisible();
      await expect(page.getByLabel(/^Horário/)).toHaveValue('10:00');
      await page.getByLabel(/^Horário/).fill('14:00');
      await page.getByRole('button', { name: /Salvar novo horário/ }).click();
      await expect(toast(page)).toContainText('Consulta reagendada.');
      await expect(cartao(page, '14:00')).toContainText('Agendada');
      await expect(cartao(page, '10:00')).toHaveCount(0);
    });
  });

  test('RN06: cancelamento exige motivo e registra quem cancelou', async ({ page }) => {
    await abrirAgendaDoDia(page);
    await cartao(page, '14:00').getByRole('button', { name: 'Cancelar' }).click();
    const dialogo = page.getByRole('dialog');

    await dialogo.getByRole('button', { name: 'Cancelar consulta' }).click();
    await expect(dialogo.getByText('Informe o motivo do cancelamento.')).toBeVisible();

    await dialogo.getByLabel(/^Motivo do cancelamento/).fill('Tutor viajou');
    await dialogo.getByRole('button', { name: 'Cancelar consulta' }).click();
    await expect(toast(page)).toContainText('Consulta cancelada.');
    await expect(cartao(page, '14:00')).toHaveCount(0);

    await page.getByLabel('Mostrar canceladas').check();
    await expect(cartao(page, '14:00')).toContainText(
      /Cancelada por Administrador VetCare em .* — Tutor viajou/,
    );
  });

  test('RN05: consulta a menos de 2 horas não pode ser cancelada', async ({ page, request }) => {
    const token = await tokenAdmin(request);
    const emUmaHora = new Date(Date.now() + 60 * 60 * 1000);
    emUmaHora.setUTCSeconds(0, 0);
    const consulta = await criarConsulta(request, token, {
      animalId,
      veterinarioId,
      dataHora: emUmaHora.toISOString(),
    });

    await test.step('a API recusa', async () => {
      const resposta = await request.post(`/api/Consultas/${consulta.id}/cancelar`, {
        data: { motivo: 'Imprevisto' },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(resposta.status()).toBe(422);
      expect((await resposta.json()).detail).toContain('pelo menos 2 horas de antecedência');
    });

    await test.step('a interface desabilita o botão', async () => {
      const data = emUmaHora.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
      const hora = emUmaHora.toLocaleTimeString('en-GB', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      });
      await page.goto(`/agenda?data=${data}&veterinarioId=${veterinarioId}`);
      const botao = cartao(page, hora).getByRole('button', { name: 'Cancelar' });
      await expect(botao).toBeDisabled();
      await expect(botao).toHaveAttribute('title', /2 horas antes/);
    });
  });

  test('integrações: cadastro do paciente, pesquisa e indicador da tela inicial', async ({
    page,
    request,
  }) => {
    await test.step('o cadastro do paciente lista as próximas consultas', async () => {
      await page.goto(`/cadastros/pacientes/${animalId}`);
      const proximas = page
        .getByRole('region', { name: 'Próximas consultas' })
        .or(page.locator('section', { hasText: 'Próximas consultas' }));
      await expect(proximas.first()).toContainText('10:30');
      await page.getByRole('link', { name: /Agendar consulta/ }).click();
      await expect(page).toHaveURL(new RegExp(`/agenda/nova\\?animalId=${animalId}`));
    });

    await test.step('a pesquisa oferece "Agendar consulta"', async () => {
      await page.goto(`/pesquisa?q=${encodeURIComponent(paciente)}`);
      await page
        .getByRole('region', { name: 'Detalhe' })
        .getByRole('link', { name: /Agendar consulta/ })
        .click();
      await expect(page.getByRole('heading', { name: 'Nova consulta' })).toBeVisible();
    });

    await test.step('"Consultas hoje" na tela inicial bate com a API', async () => {
      const token = await tokenAdmin(request);
      const { consultasHoje } = await obter<{ consultasHoje: number }>(
        request,
        token,
        '/Painel/indicadores',
      );
      await page.goto('/');
      const cartaoHoje = page
        .getByRole('region', { name: 'Indicadores' })
        .locator('div', { hasText: 'Consultas hoje' })
        .last();
      await expect(cartaoHoje.getByText(String(consultasHoje), { exact: true })).toBeVisible();
    });
  });
});
