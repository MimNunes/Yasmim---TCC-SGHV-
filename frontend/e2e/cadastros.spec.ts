import { expect, test } from '@playwright/test';
import { admin, entrar, errosDosCampos, gerarCpf, sufixo, toast } from './apoio/utilitarios';

// RF01, RF02, RF14 (busca) e RN01–RN03. Em série: os testes reaproveitam o responsável criado no primeiro.
test.describe.configure({ mode: 'serial' });

test.describe('Cadastros de responsáveis e pacientes', () => {
  const id = sufixo();
  const responsavel = { nome: `Carlos Teste ${id}`, cpf: gerarCpf() };
  const paciente = `Mel ${id}`;

  test.beforeEach(async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
  });

  test('cadastro de responsável: validações, RN02 e máscaras', async ({ page }) => {
    await page.getByRole('link', { name: /Novo Responsável/ }).click();
    await expect(page.getByRole('heading', { name: 'Novo responsável' })).toBeVisible();

    await test.step('RN03: nome, CPF e telefone obrigatórios', async () => {
      await page.getByRole('button', { name: /Salvar responsável/ }).click();
      await expect(errosDosCampos(page)).toHaveText([
        'Informe o nome.',
        'Informe o CPF.',
        'Informe o telefone.',
      ]);
    });

    await test.step('máscaras e CPF inválido', async () => {
      await page.getByLabel('Nome completo').fill(responsavel.nome);
      await page.getByLabel('CPF').pressSequentially('12345678900');
      await page.getByLabel('Telefone').pressSequentially('27988887777');
      await expect(page.getByLabel('CPF')).toHaveValue('123.456.789-00');
      await expect(page.getByLabel('Telefone')).toHaveValue('(27) 98888-7777');
      await page.getByRole('button', { name: /Salvar responsável/ }).click();
      await expect(errosDosCampos(page)).toHaveText(['CPF inválido.']);
    });

    await test.step('cadastro completo', async () => {
      await page.getByLabel('CPF').fill('');
      await page.getByLabel('CPF').pressSequentially(responsavel.cpf);
      await page.getByLabel('E-mail').fill('carlos@email.com');
      await page.getByLabel('CEP').pressSequentially('29160000');
      await page.getByLabel('Logradouro').fill('Av. Central');
      await page.getByLabel('Número').fill('100');
      await page.getByLabel('Bairro').fill('Centro');
      await page.getByLabel('Cidade').fill('Serra');
      await page.getByLabel('UF').selectOption('ES');
      await page.getByRole('button', { name: /Salvar responsável/ }).click();
      await expect(page.getByRole('heading', { name: responsavel.nome })).toBeVisible();
      await expect(toast(page)).toContainText('Responsável cadastrado.');
    });

    await test.step('RN02: o mesmo CPF não pode ser cadastrado de novo', async () => {
      await page.goto('/cadastros/responsaveis/novo');
      await page.getByLabel('Nome completo').fill('Outra pessoa');
      await page.getByLabel('CPF').pressSequentially(responsavel.cpf);
      await page.getByLabel('Telefone').pressSequentially('27977776666');
      await page.getByRole('button', { name: /Salvar responsável/ }).click();
      await expect(toast(page)).toContainText('Já existe um responsável cadastrado com este CPF.');
    });
  });

  test('cadastro de paciente a partir do responsável (RN01), edição e busca', async ({ page }) => {
    await page.goto('/cadastros/responsaveis');
    await page.getByPlaceholder(/Buscar por nome, CPF/).fill(responsavel.nome);
    await page.getByRole('link', { name: responsavel.nome }).click();

    await test.step('RN01: o responsável já vem fixado', async () => {
      await page.getByRole('link', { name: '+ Novo paciente' }).click();
      await expect(page.getByRole('heading', { name: 'Novo paciente' })).toBeVisible();
      await expect(page.locator('form section').first()).toContainText(responsavel.nome);
      await expect(page.getByRole('button', { name: 'Trocar' })).toHaveCount(0);
    });

    await test.step('RN03: nome, espécie, sexo e data de nascimento obrigatórios', async () => {
      await page.getByRole('button', { name: /Salvar paciente/ }).click();
      await expect(errosDosCampos(page)).toHaveText([
        'Informe o nome do animal.',
        'Informe a espécie.',
        'Informe o sexo.',
        'Informe a data de nascimento.',
      ]);
    });

    await test.step('cadastro', async () => {
      await page.getByLabel('Nome').fill(paciente);
      await page.getByLabel('Espécie').fill('Felina');
      await page.getByLabel('Raça').fill('SRD');
      await page.getByLabel('Fêmea').check();
      await page.getByLabel('Data de nascimento').fill('2022-03-15');
      await page.getByLabel('Peso (kg)').fill('4,3');
      await page.getByLabel('Alergias').fill('Dipirona');
      await page.getByRole('button', { name: /Salvar paciente/ }).click();
      await expect(page.getByRole('heading', { name: paciente })).toBeVisible();
      await expect(page.getByText('4,3 kg')).toBeVisible();
    });

    await test.step('edição do peso', async () => {
      await page.getByRole('link', { name: /Editar/ }).click();
      await page.getByLabel('Peso (kg)').fill('4,8');
      await page.getByRole('button', { name: /Salvar paciente/ }).click();
      await expect(page.getByText('4,8 kg')).toBeVisible();
    });

    await test.step('RF14: busca de pacientes pelo nome', async () => {
      await page
        .getByRole('navigation', { name: 'Cadastros' })
        .getByRole('link', { name: 'Pacientes' })
        .click();
      await page.getByPlaceholder(/Buscar por nome, espécie/).fill(paciente);
      await expect(page.getByText('1–1 de 1')).toBeVisible();
      await expect(page.locator('tbody')).toContainText(responsavel.nome);
    });
  });

  test('inativação e reativação do responsável', async ({ page }) => {
    await page.goto('/cadastros/responsaveis');
    await page.getByPlaceholder(/Buscar por nome, CPF/).fill(responsavel.nome);
    await page.getByRole('link', { name: responsavel.nome }).click();

    await test.step('inativa com confirmação', async () => {
      await page.getByRole('button', { name: 'Inativar' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Inativar' }).click();
      await expect(page.getByRole('button', { name: 'Reativar' })).toBeVisible();
      await expect(page.getByRole('link', { name: '+ Novo paciente' })).toHaveCount(0);
    });

    await test.step('some da busca sem "incluir inativos"', async () => {
      await page
        .getByRole('navigation', { name: 'Cadastros' })
        .getByRole('link', { name: 'Responsáveis' })
        .click();
      await page.getByPlaceholder(/Buscar por nome, CPF/).fill(responsavel.cpf.slice(0, 6));
      await expect(page.getByText('Nenhum responsável encontrado para esta busca.')).toBeVisible();
      await page.getByLabel('Incluir inativos').check();
      await expect(page.getByRole('link', { name: responsavel.nome })).toBeVisible();
    });

    await test.step('reativa', async () => {
      await page.getByRole('link', { name: responsavel.nome }).click();
      await page.getByRole('button', { name: 'Reativar' }).click();
      await expect(page.getByRole('button', { name: 'Inativar' })).toBeVisible();
    });
  });

  test('novo paciente escolhendo o responsável pela busca', async ({ page }) => {
    await page.goto('/cadastros/pacientes/novo');
    await page.getByLabel(/^Responsável/).fill(responsavel.nome);
    await page.getByRole('button', { name: new RegExp(responsavel.nome) }).click();
    await expect(page.locator('form section').first()).toContainText(responsavel.nome);
    await expect(page.getByRole('button', { name: 'Trocar' })).toBeVisible();
  });
});
