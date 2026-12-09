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

// Área do tutor (versão mínima): o atendente cria o acesso; o tutor vê só os próprios pacientes,
// consultas, histórico e vacinas, e agenda ou cancela consultas (RN04, RN05, RN06).
test.describe.configure({ mode: 'serial' });

function agoraMais(minutos: number) {
  const d = new Date(Date.now() + minutos * 60 * 1000);
  const fuso = { timeZone: 'America/Sao_Paulo' } as const;
  return `${d.toLocaleDateString('en-CA', fuso)}T${d.toLocaleTimeString('en-GB', { ...fuso, hour: '2-digit', minute: '2-digit' })}:00`;
}

// Seção (componente Secao) localizada pelo título.
const secao = (page: Page, titulo: string) =>
  page.locator('section', { has: page.getByRole('heading', { name: titulo }) });

const tokenDaPagina = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken);

test.describe('Área do tutor', () => {
  const id = sufixo();
  const tutor = {
    nome: `Tutora Área ${id}`,
    email: `tutor.area.${id}@vetcare.dev`,
    senha: 'Tutor2026abc',
  };
  const paciente = `Mel Tutor ${id}`;
  const pacienteDeOutro = `Thor Outro ${id}`;
  const vet = { nome: `Dr. Área ${id}`, email: `area.vet.${id}@vetcare.dev`, senha: 'Vet2026abc' };
  const atendente = {
    nome: `Atendente Área ${id}`,
    email: `area.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };
  let tutorId = 0;
  let pacienteDeOutroId = 0;
  let consultaDeOutroId = 0;

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    tutorId = (await criarResponsavel(request, token, tutor.nome, tutor.email)).id;
    const animalId = (await criarPaciente(request, token, tutorId, paciente)).id;
    const outro = await criarResponsavel(request, token, `Outro Tutor ${id}`);
    pacienteDeOutroId = (await criarPaciente(request, token, outro.id, pacienteDeOutro)).id;
    const veterinarioId = (
      await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' })
    ).id;
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });

    const login = await request.post('/api/Auth/login', {
      data: { email: vet.email, senha: vet.senha },
    });
    const tokenVet = (await login.json()).accessToken as string;
    const comoVet = { headers: { Authorization: `Bearer ${tokenVet}` } };

    // Carteira: uma vacina aplicada hoje, com reforço em um ano.
    const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const vacina = await request.post('/api/Vacinacoes', {
      ...comoVet,
      data: {
        animalId,
        imunobiologico: 'Antirrábica',
        dataAplicacao: hoje,
        lote: `L-${id}`,
        dataReforco: `${Number(hoje.slice(0, 4)) + 1}${hoje.slice(4)}`,
      },
    });
    expect(vacina.ok(), await vacina.text()).toBeTruthy();

    // Histórico: um atendimento encerrado com diagnóstico e tratamento.
    const atendimento = await criarConsulta(request, token, {
      animalId,
      veterinarioId,
      dataHora: agoraMais(5),
    });
    const prontuario = await request.post('/api/Prontuarios', {
      ...comoVet,
      data: { consultaId: atendimento.id },
    });
    const encerrar = await request.post(
      `/api/Prontuarios/${(await prontuario.json()).id}/encerrar`,
      { ...comoVet, data: { diagnostico: 'Dermatite alérgica.', tratamento: 'Banho semanal.' } },
    );
    expect(encerrar.ok(), await encerrar.text()).toBeTruthy();

    // RN05: consulta em 1 hora, que o tutor não pode mais cancelar.
    await criarConsulta(request, token, { animalId, veterinarioId, dataHora: agoraMais(60) });
    // RN04: amanhã às 10:00 o veterinário já atende o paciente de outro tutor.
    consultaDeOutroId = (
      await criarConsulta(request, token, {
        animalId: pacienteDeOutroId,
        veterinarioId,
        dataHora: `${amanhaBrasilia()}T10:00:00`,
      })
    ).id;
  });

  test('atendente cria o acesso do responsável à área do tutor', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);
    await page.goto(`/cadastros/responsaveis/${tutorId}`);
    const acesso = secao(page, 'Acesso à área do tutor');
    await expect(acesso).toContainText('Sem acesso.');

    await acesso.getByRole('button', { name: 'Criar acesso' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toContainText(tutor.email);
    await dialogo.getByLabel('Senha', { exact: true }).fill(tutor.senha);
    await dialogo.getByLabel('Confirmar senha').fill('Outra2026abc');
    await dialogo.getByRole('button', { name: 'Criar acesso' }).click();
    await expect(dialogo.getByText('As senhas não conferem.')).toBeVisible();

    await dialogo.getByLabel('Confirmar senha').fill(tutor.senha);
    await dialogo.getByRole('button', { name: 'Criar acesso' }).click();
    await expect(toast(page)).toContainText('Acesso criado.');
    await expect(acesso).toContainText('Acesso criado.');
    await expect(acesso.getByRole('button', { name: 'Redefinir senha' })).toBeVisible();
  });

  test('tutor vê só os próprios pacientes, com vacinas e histórico', async ({ page }) => {
    await entrar(page, tutor.email, tutor.senha, '/minha-area');
    await expect(page.getByRole('heading', { name: /Olá, Tutora/ })).toBeVisible();
    await expect(page.getByRole('link', { name: new RegExp(paciente) })).toBeVisible();
    await expect(page.getByText(pacienteDeOutro)).toHaveCount(0);

    await test.step('menu e telas da equipe ficam fora do alcance do tutor', async () => {
      await page.getByRole('button', { name: 'MENU' }).click();
      const menu = page.getByRole('navigation', { name: 'Menu principal' });
      await expect(menu.getByRole('link', { name: 'Agendar consulta' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Agenda', exact: true })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await page.goto('/cadastros/pacientes');
      await expect(page.getByRole('heading', { name: 'Acesso não permitido' })).toBeVisible();
    });

    await test.step('a API recusa dados de outro tutor e as rotas da equipe', async () => {
      const auth = { headers: { Authorization: `Bearer ${await tokenDaPagina(page)}` } };
      const animalAlheio = await page.request.get(
        `/api/MinhaArea/animais/${pacienteDeOutroId}`,
        auth,
      );
      expect(animalAlheio.status()).toBe(404);
      const cancelarAlheia = await page.request.post(
        `/api/MinhaArea/consultas/${consultaDeOutroId}/cancelar`,
        { ...auth, data: { motivo: 'Teste' } },
      );
      expect(cancelarAlheia.status()).toBe(404);
      expect((await page.request.get('/api/Tutores', auth)).status()).toBe(403);
    });

    await page.goto('/minha-area');
    await page.getByRole('link', { name: new RegExp(paciente) }).click();
    await expect(page.getByRole('heading', { name: paciente })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Carteira de vacinação' })).toContainText(
      'Antirrábica',
    );
    const historico = page.getByRole('list', { name: 'Histórico de atendimentos' });
    await expect(historico).toContainText('Dermatite alérgica.');
    await expect(historico).toContainText('Banho semanal.');
    await expect(historico).toContainText(vet.nome);
  });

  test('RN04, RN05 e RN06: tutor agenda e cancela consultas', async ({ page }) => {
    await entrar(page, tutor.email, tutor.senha, '/minha-area');
    const proximas = secao(page, 'Próximas consultas');

    await test.step('RN05: a consulta em menos de 2 horas não pode ser cancelada', async () => {
      await expect(proximas).toContainText('Cancelamento só com 2 h de antecedência');
    });

    await page.getByRole('link', { name: '+ Agendar consulta' }).click();
    await expect(page).toHaveURL(/\/minha-area\/agendar/);
    await page.getByLabel(/^Veterinário/).selectOption({ label: `${vet.nome} — Ortopedia` });
    await page.getByLabel(/^Data/).fill(amanhaBrasilia());
    await page.getByLabel(/^Horário/).fill('10:00');
    await page.getByLabel(/^Motivo/).fill('Check-up anual');

    await test.step('RN04: horário ocupado do veterinário é recusado', async () => {
      await page.getByRole('button', { name: '💾 Agendar consulta' }).click();
      await expect(page.getByText(/O veterinário já tem uma consulta nesse horário/)).toBeVisible();
    });

    await page.getByLabel(/^Horário/).fill('11:00');
    await page.getByRole('button', { name: '💾 Agendar consulta' }).click();
    await expect(toast(page)).toContainText('Consulta agendada.');
    await expect(page).toHaveURL('/minha-area');
    const nova = proximas.getByRole('listitem').filter({ hasText: 'Check-up anual' });
    await expect(nova).toContainText('11:00');

    await test.step('RN06: o cancelamento exige motivo', async () => {
      await nova.getByRole('button', { name: 'Cancelar' }).click();
      const dialogo = page.getByRole('dialog');
      await dialogo.getByRole('button', { name: 'Cancelar consulta' }).click();
      await expect(dialogo.getByText('Informe o motivo do cancelamento.')).toBeVisible();
      await dialogo.getByLabel(/^Motivo do cancelamento/).fill('Viagem marcada');
      await dialogo.getByRole('button', { name: 'Cancelar consulta' }).click();
    });
    await expect(toast(page)).toContainText('Consulta cancelada.');
    await expect(nova).toHaveCount(0);
    await expect(
      secao(page, 'Consultas anteriores')
        .getByRole('listitem')
        .filter({ hasText: 'Viagem marcada' }),
    ).toContainText('Cancelada');
  });
});
