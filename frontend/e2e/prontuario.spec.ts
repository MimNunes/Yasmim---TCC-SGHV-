import { expect, type Page, test } from '@playwright/test';
import {
  amanhaBrasilia,
  criarConsulta,
  criarFuncionario,
  criarPaciente,
  criarResponsavel,
  tokenAdmin,
} from './apoio/api';
import { entrar, sufixo, toast } from './apoio/utilitarios';

// RF04 — prontuário eletrônico. RN07 (só veterinário registra), RN08 (encerrado é imutável, correção
// por aditamento), RN09 (encerrar exige diagnóstico ou evolução) e RN22 (retorno no encerramento).
test.describe.configure({ mode: 'serial' });

// "AAAA-MM-DD" e "HH:mm" no horário de Brasília, daqui a N minutos.
function brasilia(minutosAFrente: number) {
  const d = new Date(Date.now() + minutosAFrente * 60 * 1000);
  const fuso = { timeZone: 'America/Sao_Paulo' } as const;
  return {
    data: d.toLocaleDateString('en-CA', fuso),
    hora: d.toLocaleTimeString('en-GB', { ...fuso, hour: '2-digit', minute: '2-digit' }),
  };
}

test.describe('Prontuário eletrônico', () => {
  const id = sufixo();
  const paciente = `Mel Prontuário ${id}`;
  const vet = {
    nome: `Dr. Prontuário ${id}`,
    email: `pront.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  const atendente = {
    nome: `Atendente Prontuário ${id}`,
    email: `pront.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };
  // Consulta de hoje, daqui a 5 minutos: o atendimento só pode começar no dia da consulta.
  const consulta = brasilia(5);
  const amanha = amanhaBrasilia();
  let animalId = 0;
  let veterinarioId = 0;
  let prontuarioId = 0;

  const cartao = (page: Page, hora: string) =>
    page
      .getByRole('list', { name: 'Consultas do dia' })
      .getByRole('listitem')
      .filter({ has: page.getByText(hora, { exact: true }) });

  const abrirAgenda = (page: Page, data: string) =>
    page.goto(`/agenda?data=${data}&veterinarioId=${veterinarioId}`);

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, `Tutor Prontuário ${id}`);
    animalId = (await criarPaciente(request, token, tutor.id, paciente)).id;
    veterinarioId = (await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' })).id;
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });
    await criarConsulta(request, token, {
      animalId,
      veterinarioId,
      dataHora: `${consulta.data}T${consulta.hora}:00`,
    });
  });

  test('RN07: atendente vê a consulta, mas não inicia o atendimento', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);
    await abrirAgenda(page, consulta.data);
    await expect(cartao(page, consulta.hora)).toContainText(paciente);
    await expect(
      cartao(page, consulta.hora).getByRole('button', { name: /Iniciar atendimento/ }),
    ).toHaveCount(0);

    await test.step('a API também recusa (403)', async () => {
      const token = await page.evaluate(
        () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
      );
      const resposta = await page.request.post('/api/Prontuarios', {
        data: { consultaId: 1 },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(resposta.status()).toBe(403);
    });
  });

  test('veterinário inicia o atendimento pela agenda e salva o registro', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);
    await abrirAgenda(page, consulta.data);
    await cartao(page, consulta.hora)
      .getByRole('button', { name: /Iniciar atendimento/ })
      .click();

    await expect(page).toHaveURL(/\/prontuarios\/\d+$/);
    prontuarioId = Number(page.url().split('/').pop());
    await expect(page.getByRole('heading', { name: `Prontuário — ${paciente}` })).toBeVisible();
    // Alergia do cadastro em destaque durante o atendimento.
    await expect(page.getByRole('note')).toContainText('Dipirona');

    await page.getByLabel('Anamnese').fill('Tutor relata apatia e falta de apetite há 2 dias.');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(toast(page)).toContainText('Registro salvo.');

    await test.step('na agenda, a consulta fica "Em atendimento" e não pode ser reagendada', async () => {
      await abrirAgenda(page, consulta.data);
      const card = cartao(page, consulta.hora);
      await expect(card).toContainText('Em atendimento');
      await expect(card.getByRole('link', { name: 'Reagendar' })).toHaveCount(0);
      await expect(card.getByRole('button', { name: 'Cancelar' })).toHaveCount(0);
      await card.getByRole('link', { name: '🩺 Prontuário' }).click();
      await expect(page.getByLabel('Anamnese')).toHaveValue(/apatia/);
    });
  });

  test('RN09, RN22 e RN08: encerrar com retorno e corrigir por aditamento', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto(`/prontuarios/${prontuarioId}`);

    await test.step('RN09: sem diagnóstico nem evolução não encerra', async () => {
      await page.getByRole('button', { name: 'Encerrar atendimento' }).click();
      await expect(
        page.getByText('Preencha o diagnóstico ou a evolução clínica para encerrar.').first(),
      ).toBeVisible();
      await expect(page.getByRole('dialog')).toBeHidden();
    });

    await test.step('RN22: encerra agendando o retorno para amanhã', async () => {
      await page.getByLabel('Diagnóstico').fill('Gastroenterite leve.');
      await page.getByLabel('Tratamento e conduta').fill('Dieta leve e hidratação por 3 dias.');
      await page.getByRole('button', { name: 'Encerrar atendimento' }).click();
      const dialogo = page.getByRole('dialog');
      await dialogo.getByLabel('Agendar retorno (RN22)').check();
      await dialogo.getByLabel(/^Data do retorno/).fill(amanha);
      await dialogo.getByLabel(/^Horário/).fill('09:00');
      await dialogo.getByRole('button', { name: 'Encerrar', exact: true }).click();
      await expect(toast(page)).toContainText('Retorno agendado para');
    });

    await test.step('RN08: encerrado fica somente leitura', async () => {
      await expect(page.getByText('Encerrado', { exact: true })).toBeVisible();
      await expect(page.getByLabel('Anamnese')).toHaveCount(0);
      await expect(page.getByText('Gastroenterite leve.')).toBeVisible();

      const token = await page.evaluate(
        () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
      );
      const resposta = await page.request.put(`/api/Prontuarios/${prontuarioId}`, {
        data: { diagnostico: 'Tentativa de alteração' },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(resposta.status()).toBe(409);
    });

    await test.step('RN08: correção registrada como aditamento, com o veterinário', async () => {
      await page.getByLabel(/^Novo aditamento/).fill('Correção: dieta leve por 5 dias.');
      await page.getByRole('button', { name: 'Registrar aditamento' }).click();
      await expect(toast(page)).toContainText('Aditamento registrado.');
      const aditamentos = page.getByRole('list', { name: 'Aditamentos' });
      await expect(aditamentos).toContainText('Correção: dieta leve por 5 dias.');
      await expect(aditamentos).toContainText(vet.nome);
    });

    await test.step('consulta realizada e retorno na agenda de amanhã', async () => {
      await abrirAgenda(page, consulta.data);
      await expect(cartao(page, consulta.hora)).toContainText('Realizada');
      await abrirAgenda(page, amanha);
      await expect(cartao(page, '09:00')).toContainText('Retorno');
      await expect(cartao(page, '09:00')).toContainText(paciente);
    });
  });

  test('histórico clínico no cadastro do paciente e na pesquisa', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);

    await page.goto(`/cadastros/pacientes/${animalId}`);
    const historico = page.getByRole('list', { name: 'Histórico clínico' });
    await expect(historico).toContainText('Gastroenterite leve.');
    await expect(historico).toContainText('Encerrado');
    await expect(historico).toContainText('1 aditamento');

    await test.step('atendente lê o prontuário, sem editar nem aditar', async () => {
      await historico.getByRole('link').first().click();
      await expect(page).toHaveURL(`/prontuarios/${prontuarioId}`);
      await expect(page.getByText('Gastroenterite leve.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Registrar aditamento' })).toHaveCount(0);
    });

    await test.step('aba "Histórico" da pesquisa global', async () => {
      await page.goto(`/pesquisa?q=${encodeURIComponent(paciente)}`);
      await page.getByRole('tab', { name: 'Histórico' }).click();
      await expect(page.getByRole('tabpanel')).toContainText('Gastroenterite leve.');
    });
  });
});
