import { expect, test } from '@playwright/test';
import { admin, entrar, errosDosCampos, gerarCpf, sair, sufixo, toast } from './apoio/utilitarios';

// RF09, RF10, RN18 e RN19. Em série: os testes reaproveitam a funcionária criada no primeiro.
test.describe.configure({ mode: 'serial' });

test.describe('Funcionários', () => {
  const id = sufixo();
  const atendente = {
    nome: `Carla Atendente ${id}`,
    email: `carla.${id}@vetcare.dev`,
    senha: 'Carla2026a',
    novaSenha: 'Carla2026Nova',
  };

  test('cadastro de funcionário: validações, CRMV (RN07) e senha', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page.goto('/cadastros/funcionarios');
    await expect(page.getByRole('navigation', { name: 'Cadastros' })).toContainText('Veterinários');
    await page.getByRole('link', { name: '+ Novo funcionário' }).click();

    await test.step('campos obrigatórios', async () => {
      await page.getByRole('button', { name: /Salvar funcionário/ }).click();
      await expect(errosDosCampos(page)).toContainText([
        'Informe o nome completo.',
        'Informe o CPF.',
        'Informe o cargo.',
        'Informe a data de admissão.',
        'Selecione o perfil de acesso.',
        'Informe o telefone.',
      ]);
    });

    await test.step('veterinário exige CRMV; senhas precisam conferir', async () => {
      await page.getByLabel('Nome completo').fill(atendente.nome);
      await page.getByLabel('CPF').pressSequentially(gerarCpf());
      await page.getByLabel('Sexo').selectOption('Feminino');
      await page.getByLabel('Cargo').selectOption('Atendente');
      await page.getByLabel('Departamento').selectOption('Recepção');
      await page.getByLabel('Tipo de contrato').selectOption('Clt');
      await page.getByLabel('Data de admissão').fill('2025-03-10');
      await page.getByLabel('Carga horária semanal (h)').fill('44');
      await page.getByLabel('Salário (R$)').fill('2.350,00');
      await page.getByRole('radio', { name: 'Veterinário' }).check();
      await page.getByLabel('Telefone').pressSequentially('27991112222');
      await page.getByLabel('E-mail (login)').fill(atendente.email);
      await page.getByLabel('Cidade').fill('Serra');
      await page.getByLabel('UF').selectOption('ES');
      await page.getByLabel(/^Senha/).fill(atendente.senha);
      await page.getByLabel('Confirmar senha').fill('OutraSenha1');
      await page.getByRole('button', { name: /Salvar funcionário/ }).click();
      await expect(errosDosCampos(page)).toHaveText([
        'Informe o CRMV do veterinário.',
        'As senhas não conferem.',
      ]);
    });

    await test.step('cadastra como atendente', async () => {
      await page.getByRole('radio', { name: 'Atendente' }).check();
      await page.getByLabel('Confirmar senha').fill(atendente.senha);
      await page.getByRole('button', { name: /Salvar funcionário/ }).click();
      await expect(page.getByRole('heading', { name: atendente.nome })).toBeVisible();
      await expect(toast(page)).toContainText('Funcionário cadastrado.');
      await expect(page.getByText('Perfil de acesso: Atendente')).toBeVisible();
    });
  });

  test('redefinição de senha e inativação (RN19)', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page.goto('/cadastros/funcionarios');
    await page.getByPlaceholder(/Buscar por nome/).fill(atendente.email);
    await page.getByRole('link', { name: atendente.nome }).click();

    await test.step('redefine a senha', async () => {
      await page.getByRole('button', { name: /Redefinir senha/ }).click();
      const dialogo = page.getByRole('dialog');
      await dialogo.getByLabel('Nova senha', { exact: true }).fill('fraca');
      await dialogo.getByRole('button', { name: 'Redefinir' }).click();
      await expect(dialogo.locator('p.text-danger').first()).toHaveText(
        'A senha deve ter pelo menos 8 caracteres.',
      );
      await dialogo.getByLabel('Nova senha', { exact: true }).fill(atendente.novaSenha);
      await dialogo.getByLabel('Confirmar nova senha').fill(atendente.novaSenha);
      await dialogo.getByRole('button', { name: 'Redefinir' }).click();
      await expect(toast(page)).toContainText('Senha redefinida.');
    });

    await test.step('RN19: inativa e reativa', async () => {
      await page.getByRole('button', { name: 'Inativar' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Inativar' }).click();
      await expect(page.getByRole('button', { name: 'Reativar' })).toBeVisible();
      await page.getByRole('button', { name: 'Reativar' }).click();
      await expect(page.getByRole('button', { name: 'Inativar' })).toBeVisible();
    });

    await test.step('o administrador não pode inativar a si mesmo', async () => {
      await page.goto('/cadastros/funcionarios');
      await page.getByPlaceholder(/Buscar por nome/).fill(admin().email);
      await page
        .getByRole('link', { name: /Administrador/ })
        .first()
        .click();
      await expect(page.getByRole('heading', { name: /\(você\)/ })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Inativar' })).toHaveCount(0);
    });
  });

  test('RN18: atendente não acessa a gestão da equipe', async ({ page }) => {
    await entrar(page, atendente.email, atendente.novaSenha);
    await page.goto('/cadastros/pacientes');
    const menu = page.getByRole('navigation', { name: 'Cadastros' });
    await expect(menu).toContainText('Pacientes');
    await expect(menu).not.toContainText('Funcionários');

    await page.goto('/cadastros/funcionarios');
    await expect(page.getByRole('heading', { name: 'Acesso não permitido' })).toBeVisible();
    await sair(page);
  });
});
