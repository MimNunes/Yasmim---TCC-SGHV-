import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import {
  amanhaBrasilia,
  criarConsulta,
  criarFuncionario,
  criarPaciente,
  criarResponsavel,
  tokenAdmin,
} from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RNF06 (LGPD): política de privacidade, cópia dos dados do titular (art. 18, II e V) e eliminação por
// anonimização (art. 18, VI), com o histórico clínico conservado (art. 16, I).
test.describe.configure({ mode: 'serial' });

const secao = (page: Page, titulo: string) =>
  page.locator('section', { has: page.getByRole('heading', { name: titulo }) });

// Baixa o arquivo gerado pelo clique e devolve o JSON.
async function baixarJson(page: Page, botao: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: botao }).click(),
  ]);
  // biome-ignore lint/suspicious/noExplicitAny: estrutura conferida campo a campo no teste
  return JSON.parse(await readFile((await download.path()) as string, 'utf-8')) as any;
}

test.describe('LGPD', () => {
  const id = sufixo();
  const tutor = {
    nome: `Titular LGPD ${id}`,
    email: `titular.lgpd.${id}@vetcare.dev`,
    senha: 'Lgpd2026abc',
  };
  const paciente = `Bolt LGPD ${id}`;
  const atendente = {
    nome: `Atendente LGPD ${id}`,
    email: `lgpd.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };
  let tutorId = 0;
  let consultaId = 0;

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const auth = { headers: { Authorization: `Bearer ${token}` } };
    tutorId = (await criarResponsavel(request, token, tutor.nome, tutor.email)).id;
    const animalId = (await criarPaciente(request, token, tutorId, paciente)).id;
    const outro = await criarResponsavel(request, token, `Outro LGPD ${id}`);
    await criarPaciente(request, token, outro.id, `Outro Pet ${id}`);
    const vet = await criarFuncionario(request, token, {
      nome: `Dr. LGPD ${id}`,
      email: `lgpd.vet.${id}@vetcare.dev`,
      senha: 'Vet2026abc',
      perfil: 'Veterinario',
    });
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });
    consultaId = (
      await criarConsulta(request, token, {
        animalId,
        veterinarioId: vet.id,
        dataHora: `${amanhaBrasilia()}T15:00:00`,
      })
    ).id;
    const acesso = await request.put(`/api/Tutores/${tutorId}/acesso`, {
      ...auth,
      data: { senha: tutor.senha },
    });
    expect(acesso.ok(), await acesso.text()).toBeTruthy();
  });

  test('a política de privacidade é pública e está no login', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'política de privacidade' }).click();
    await expect(page).toHaveURL('/privacidade');
    await expect(page.getByRole('heading', { name: 'Política de privacidade' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Seus direitos' })).toBeVisible();
    await expect(page.getByText(/art\. 18/).first()).toBeVisible();
  });

  test('art. 18, II e V: o tutor baixa a cópia dos próprios dados', async ({ page }) => {
    await entrar(page, tutor.email, tutor.senha, '/minha-area');
    const dados = await baixarJson(page, 'Baixar meus dados');
    expect(dados.cadastro.nome).toBe(tutor.nome);
    expect(dados.cadastro.email).toBe(tutor.email);
    expect(dados.animais.map((a: { animal: { nome: string } }) => a.animal.nome)).toEqual([
      paciente,
    ]);
    expect(dados.consultas).toHaveLength(1);
    expect(JSON.stringify(dados)).not.toContain(`Outro Pet ${id}`);
    await expect(toast(page)).toContainText('Cópia dos seus dados gerada.');
  });

  test('só o administrador exporta e anonimiza os dados de um responsável', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);
    await page.goto(`/cadastros/responsaveis/${tutorId}`);
    await expect(page.getByRole('heading', { name: tutor.nome })).toBeVisible();
    await expect(secao(page, 'Dados pessoais (LGPD)')).toHaveCount(0);

    const auth = {
      headers: {
        Authorization: `Bearer ${await page.evaluate(
          () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
        )}`,
      },
    };
    expect((await page.request.get(`/api/Tutores/${tutorId}/dados`, auth)).status()).toBe(403);
    expect((await page.request.post(`/api/Tutores/${tutorId}/anonimizar`, auth)).status()).toBe(
      403,
    );
  });

  test('art. 18, VI: o administrador anonimiza o responsável e o histórico é conservado', async ({
    page,
  }) => {
    await entrar(page, admin().email, admin().senha);
    await page.goto(`/cadastros/responsaveis/${tutorId}`);
    const lgpd = secao(page, 'Dados pessoais (LGPD)');

    await test.step('exportação pela clínica', async () => {
      const dados = await baixarJson(page, 'Exportar dados');
      expect(dados.cadastro.nome).toBe(tutor.nome);
    });

    await test.step('consulta agendada impede a anonimização', async () => {
      await lgpd.getByRole('button', { name: 'Anonimizar' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Anonimizar' }).click();
      await expect(toast(page)).toContainText('tem consultas agendadas');
    });

    // A consulta é cancelada na recepção.
    const token = await page.evaluate(
      () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
    );
    const cancelar = await page.request.post(`/api/Consultas/${consultaId}/cancelar`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { motivo: 'Pedido de eliminação dos dados' },
    });
    expect(cancelar.ok()).toBeTruthy();

    await lgpd.getByRole('button', { name: 'Anonimizar' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toContainText('Não é possível desfazer.');
    await dialogo.getByRole('button', { name: 'Anonimizar' }).click();
    await expect(toast(page)).toContainText('Dados pessoais anonimizados.');

    await expect(page.getByRole('heading', { name: 'Titular anonimizado' })).toBeVisible();
    await expect(page.getByText(/Dados pessoais anonimizados em/)).toBeVisible();
    await expect(page.getByRole('link', { name: /Editar/ })).toHaveCount(0);
    await expect(secao(page, 'Acesso à área do tutor')).toHaveCount(0);

    await test.step('o histórico do paciente é conservado, sem identificar o titular', async () => {
      const dados = await baixarJson(page, 'Exportar dados');
      expect(dados.cadastro.nome).toBe('Titular anonimizado');
      expect(dados.cadastro.email).toBeNull();
      expect(dados.cadastro.telefone).toBe('');
      expect(JSON.stringify(dados)).not.toContain(tutor.email);
      expect(dados.animais[0].animal.nome).toBe(paciente);
      expect(dados.consultas).toHaveLength(1);
    });

    await test.step('o nome sai das buscas e o login do tutor deixa de existir', async () => {
      const busca = await page.request.get(
        `/api/Tutores?incluirInativos=true&busca=${encodeURIComponent(tutor.nome)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      expect((await busca.json()).total).toBe(0);
      const login = await page.request.post('/api/Auth/login', {
        data: { email: tutor.email, senha: tutor.senha },
      });
      expect(login.status()).toBe(401);
    });
  });
});
