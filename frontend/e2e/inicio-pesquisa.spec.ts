import { expect, test } from '@playwright/test';
import { criarFuncionario, criarPaciente, criarResponsavel, obter, tokenAdmin } from './apoio/api';
import { admin, entrar, sufixo } from './apoio/utilitarios';

// Tela inicial (protótipo "tela inicial") e pesquisa global (RF14, protótipo "Pesquisa").
test.describe.configure({ mode: 'serial' });

test.describe('Tela inicial e pesquisa global', () => {
  const id = sufixo();
  const tutorNome = `Maria Pesquisa ${id}`;
  const pacienteNome = `Rex ${id}`;
  const veterinario = { nome: `Dr. Carlos Mendes ${id}`, email: `carlos.vet.${id}@vetcare.dev` };
  const atendente = { email: `ana.atd.${id}@vetcare.dev`, senha: 'Atend2026a' };
  let tutorCpf = '';

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, tutorNome);
    tutorCpf = tutor.cpf;
    await criarPaciente(request, token, tutor.id, pacienteNome);
    await criarFuncionario(request, token, {
      ...veterinario,
      senha: 'Vet2026abc',
      perfil: 'Veterinario',
    });
    await criarFuncionario(request, token, {
      nome: `Ana Atendente ${id}`,
      ...atendente,
      perfil: 'Atendente',
    });
  });

  test('tela inicial: indicadores e blocos de módulos do administrador', async ({
    page,
    request,
  }) => {
    await entrar(page, admin().email, admin().senha);
    const token = await tokenAdmin(request);
    const { pacientesAtivos } = await obter<{ pacientesAtivos: number }>(
      request,
      token,
      '/Painel/indicadores',
    );

    await test.step('indicador de pacientes ativos bate com a API', async () => {
      const indicadores = page.getByRole('region', { name: 'Indicadores' });
      const cartao = indicadores.locator('div', { hasText: 'Pacientes ativos' }).last();
      await expect(
        cartao.getByText(pacientesAtivos.toLocaleString('pt-BR'), { exact: true }),
      ).toBeVisible();
      await expect(indicadores).toContainText('Consultas hoje');
    });

    await test.step('módulos prontos são links; os futuros aparecem desabilitados', async () => {
      const modulos = page.getByRole('navigation', { name: 'Módulos do sistema' });
      await expect(modulos.getByRole('link', { name: 'Pesquisa' })).toBeVisible();
      await expect(modulos.getByRole('link', { name: 'Cadastros' })).toBeVisible();
      await expect(modulos.getByRole('link', { name: 'Agenda' })).toBeVisible();
      await expect(modulos.getByRole('link', { name: /Financeiro/ })).toBeVisible();
      await expect(modulos.getByText('Venda')).toHaveAttribute('aria-disabled', 'true');
      await expect(modulos.getByText('Configurar')).toBeVisible(); // exclusivo do administrador
    });

    await test.step('bloco Cadastros abre o módulo', async () => {
      await page
        .getByRole('navigation', { name: 'Módulos do sistema' })
        .getByRole('link', { name: 'Cadastros' })
        .click();
      await expect(page).toHaveURL('/cadastros/pacientes');
    });
  });

  test('busca rápida de paciente na tela inicial abre a pesquisa com o detalhe', async ({
    page,
  }) => {
    await entrar(page, admin().email, admin().senha);
    await page.getByRole('searchbox', { name: 'Buscar Paciente', exact: true }).fill(pacienteNome);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/pesquisa\?q=/);

    const resultados = page.getByRole('region', { name: 'Resultados' });
    const detalhe = page.getByRole('region', { name: 'Detalhe' });
    await expect(resultados).toContainText('1 resultado');
    await expect(detalhe.getByRole('heading', { name: pacienteNome })).toBeVisible();
    await expect(detalhe).toContainText(tutorNome);
    await expect(detalhe).toContainText('Dipirona');
    await expect(detalhe.getByRole('link', { name: /Agendar consulta/ })).toBeVisible();
    // Solicitar exame é ação do veterinário (RF15): o administrador não a vê.
    await expect(detalhe.getByRole('link', { name: /Solicitar exame/ })).toHaveCount(0);

    await detalhe.getByRole('link', { name: /Ver cadastro completo/ }).click();
    await expect(page.getByRole('heading', { name: pacienteNome })).toBeVisible();
    await expect(page).toHaveURL(/\/cadastros\/pacientes\/\d+$/);
  });

  test('pesquisa no cabeçalho pelo CPF do responsável encontra o paciente', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page.getByRole('searchbox', { name: /Buscar paciente, responsável/ }).fill(tutorCpf);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('region', { name: 'Resultados' })).toContainText(pacienteNome);
  });

  test('filtros: responsáveis, veterinários e categoria futura', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page.goto(`/pesquisa?q=${encodeURIComponent(tutorNome)}`);
    const detalhe = page.getByRole('region', { name: 'Detalhe' });

    await test.step('responsáveis: detalhe lista os pacientes do tutor', async () => {
      await page.getByRole('button', { name: /Responsáveis/ }).click();
      await expect(page.getByRole('button', { name: /Responsáveis/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(detalhe.getByRole('heading', { name: tutorNome })).toBeVisible();
      await expect(detalhe).toContainText(pacienteNome);
      await expect(detalhe.getByRole('link', { name: /Novo paciente/ })).toBeVisible();
    });

    await test.step('veterinários: busca por nome', async () => {
      await page.getByRole('searchbox', { name: 'Termo de busca' }).fill(veterinario.nome);
      await page.getByRole('button', { name: /Veterinários/ }).click();
      await page.getByRole('button', { name: 'Pesquisar' }).click();
      await expect(detalhe.getByRole('heading', { name: veterinario.nome })).toBeVisible();
      await expect(detalhe).toContainText('Ortopedia');
    });

    await test.step('exames é filtro ativo; consultas aparece desabilitado', async () => {
      await expect(page.getByRole('button', { name: /Exames/ })).toBeEnabled();
      await expect(page.locator('[aria-disabled="true"]', { hasText: 'Consultas' })).toBeVisible();
    });
  });

  test('RN18: blocos de módulos conforme o perfil do atendente', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);
    const modulos = page.getByRole('navigation', { name: 'Módulos do sistema' });
    await expect(modulos).toContainText('Financeiro');
    await expect(modulos).not.toContainText('Exames');
    await expect(modulos).not.toContainText('Internação');
    await expect(modulos).not.toContainText('Configurar');
  });
});
