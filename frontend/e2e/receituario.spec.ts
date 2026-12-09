import { expect, type Page, test } from '@playwright/test';
import {
  criarConsulta,
  criarFuncionario,
  criarPaciente,
  criarResponsavel,
  tokenAdmin,
} from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RF06 — receituário veterinário digital, emitido no atendimento (RF04), com a baixa automática do
// estoque (RN13) e o aviso de indisponibilidade. RN14 (lote vencido) é verificada pela API, pois o
// estoque não aceita a entrada de lotes vencidos para montar o cenário pela tela.
test.describe.configure({ mode: 'serial' });

function agoraMais(minutos: number) {
  const d = new Date(Date.now() + minutos * 60 * 1000);
  const fuso = { timeZone: 'America/Sao_Paulo' } as const;
  return `${d.toLocaleDateString('en-CA', fuso)}T${d.toLocaleTimeString('en-GB', { ...fuso, hour: '2-digit', minute: '2-digit' })}:00`;
}

test.describe('Receituário', () => {
  const id = sufixo();
  const paciente = `Thor Receita ${id}`;
  const vet = {
    nome: `Dr. Receita ${id}`,
    email: `receita.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  const meloxicam = `Meloxicam ${id}`;
  const dipirona = `Dipirona ${id}`;
  let prontuarioId = 0;
  let meloxicamId = 0;

  const medicamento = (page: Page, n: number) =>
    page.getByRole('listitem', { name: `Medicamento ${n}` });

  const escolherDoEstoque = async (page: Page, n: number, nome: string) => {
    await medicamento(page, n)
      .getByLabel(/^Medicamento/)
      .fill(nome);
    await page
      .getByRole('list', { name: 'Medicamentos do estoque' })
      .getByRole('button', { name: new RegExp(nome) })
      .click();
  };

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const auth = { Authorization: `Bearer ${token}` };
    const tutor = await criarResponsavel(request, token, `Tutor Receita ${id}`);
    const animalId = (await criarPaciente(request, token, tutor.id, paciente)).id;
    const veterinarioId = (
      await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' })
    ).id;
    const consulta = await criarConsulta(request, token, {
      animalId,
      veterinarioId,
      dataHora: agoraMais(5),
    });

    // Atendimento em andamento.
    const login = await request.post('/api/Auth/login', {
      data: { email: vet.email, senha: vet.senha },
    });
    const tokenVet = (await login.json()).accessToken as string;
    const prontuario = await request.post('/api/Prontuarios', {
      data: { consultaId: consulta.id },
      headers: { Authorization: `Bearer ${tokenVet}` },
    });
    prontuarioId = (await prontuario.json()).id;

    // Estoque: Meloxicam com 10 comprimidos; Dipirona sem estoque.
    const criarItem = async (nome: string) => {
      const r = await request.post('/api/Estoque', {
        data: {
          nome,
          tipo: 'Medicamento',
          concentracao: '2 mg',
          unidade: 'comprimidos',
          estoqueMinimo: 2,
        },
        headers: auth,
      });
      expect(r.status()).toBe(201);
      return (await r.json()).id as number;
    };
    meloxicamId = await criarItem(meloxicam);
    await criarItem(dipirona);
    const entrada = await request.post(`/api/Estoque/${meloxicamId}/entradas`, {
      data: { lote: 'MX1', validade: '2030-12-31', quantidade: 10, motivo: 'Compra' },
      headers: auth,
    });
    expect(entrada.ok()).toBeTruthy();
  });

  test('veterinário emite o receituário no atendimento, com baixa no estoque (RN13)', async ({
    page,
  }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto(`/prontuarios/${prontuarioId}`);
    await page.getByRole('link', { name: '+ Emitir receituário' }).click();
    await expect(page.getByRole('heading', { name: 'Emitir receituário' })).toBeVisible();
    await expect(page.getByRole('note')).toContainText('Dipirona'); // alergia do paciente em destaque

    await test.step('validação: medicamento e posologia obrigatórios', async () => {
      await page.getByRole('button', { name: /Emitir receituário/ }).click();
      await expect(page.getByText('Informe o medicamento.')).toBeVisible();
      await expect(page.getByText(/Informe a posologia/)).toBeVisible();
    });

    await test.step('medicamento do estoque, dispensado pela clínica', async () => {
      await escolherDoEstoque(page, 1, meloxicam);
      await expect(medicamento(page, 1)).toContainText('10 comprimidos disponíveis');
      await expect(medicamento(page, 1).getByLabel(/Dispensar pela clínica/)).toBeChecked();
      await medicamento(page, 1)
        .getByLabel(/^Quantidade/)
        .fill('50');
      // RN13: aviso antecipado de indisponibilidade.
      await expect(medicamento(page, 1).getByRole('alert')).toContainText('Indisponível');
      await medicamento(page, 1)
        .getByLabel(/^Quantidade/)
        .fill('5');
      await expect(medicamento(page, 1).getByRole('alert')).toHaveCount(0);
      await medicamento(page, 1)
        .getByLabel(/^Posologia/)
        .fill('1 comprimido a cada 24 horas, por 5 dias');
    });

    await test.step('medicamento externo, para o responsável adquirir', async () => {
      await page.getByRole('button', { name: '+ Adicionar medicamento' }).click();
      await medicamento(page, 2)
        .getByLabel(/^Medicamento/)
        .fill('Omeprazol 10 mg');
      await medicamento(page, 2)
        .getByLabel(/^Posologia/)
        .fill('1 cápsula em jejum, por 5 dias');
    });

    await page.getByLabel('Orientações gerais').fill('Retornar em 7 dias.');
    await page.getByRole('button', { name: /Emitir receituário/ }).click();
    await expect(toast(page)).toContainText('1 medicamento(s) baixado(s) do estoque');
    await expect(page).toHaveURL(/\/receituarios\/\d+$/);

    const receita = page.getByRole('article', { name: 'Receituário' });
    await expect(receita).toContainText(paciente);
    await expect(receita).toContainText(
      `${meloxicam} 2 mg — 5 comprimidos dispensados pela clínica`,
    );
    await expect(receita).toContainText('Omeprazol 10 mg');
    await expect(receita).toContainText('Retornar em 7 dias.');
    await expect(receita).toContainText(vet.nome);
    await expect(receita).toContainText('CRMV-ES');
    await expect(page.getByRole('button', { name: /Imprimir/ })).toBeVisible();
  });

  test('RN13: medicamento sem estoque não é dispensado, mas pode ser prescrito', async ({
    page,
  }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto(`/receituarios/novo?prontuarioId=${prontuarioId}`);

    await escolherDoEstoque(page, 1, dipirona);
    await expect(medicamento(page, 1)).toContainText('sem estoque dentro da validade');
    // O paciente é alérgico a dipirona: o formulário avisa.
    await expect(medicamento(page, 1).getByRole('alert')).toContainText(
      'alergia registrada a “Dipirona”',
    );
    await expect(medicamento(page, 1).getByLabel(/Dispensar pela clínica/)).not.toBeChecked();
    await medicamento(page, 1)
      .getByLabel(/^Posologia/)
      .fill('1 comprimido se houver dor');

    await test.step('forçando a dispensação, a API recusa e nada é gravado', async () => {
      await medicamento(page, 1)
        .getByLabel(/Dispensar pela clínica/)
        .check();
      await medicamento(page, 1)
        .getByLabel(/^Quantidade/)
        .fill('1');
      await page.getByRole('button', { name: /Emitir receituário/ }).click();
      await expect(toast(page)).toContainText(`${dipirona} 2 mg indisponível`);
      await expect(page).toHaveURL(/\/receituarios\/novo/);
    });

    await medicamento(page, 1)
      .getByLabel(/Dispensar pela clínica/)
      .uncheck();
    await page.getByRole('button', { name: /Emitir receituário/ }).click();
    // O aviso de erro anterior fica 10 s na tela: procura o de sucesso pelo texto.
    await expect(page.getByText('Receituário emitido.')).toBeVisible();
    await expect(page).toHaveURL(/\/receituarios\/\d+$/);
    await expect(page.getByRole('article', { name: 'Receituário' })).toContainText(
      `${dipirona} 2 mg`,
    );
  });

  test('prontuário lista os receituários e o estoque registra a baixa da prescrição', async ({
    page,
  }) => {
    await entrar(page, admin().email, admin().senha);

    await test.step('RN07: só o veterinário emite (API)', async () => {
      const token = await page.evaluate(
        () => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken,
      );
      const resposta = await page.request.post('/api/Receituarios', {
        data: { prontuarioId, itens: [{ medicamento: 'Teste', posologia: 'Teste' }] },
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(resposta.status()).toBe(403);
    });

    await page.goto(`/prontuarios/${prontuarioId}`);
    await expect(
      page.getByRole('list', { name: 'Receituários' }).getByRole('listitem'),
    ).toHaveCount(2);
    await expect(page.getByRole('link', { name: '+ Emitir receituário' })).toHaveCount(0);

    await page.goto(`/estoque/${meloxicamId}`);
    await expect(page.getByText('5 comprimidos').first()).toBeVisible();
    await expect(page.getByRole('table', { name: 'Movimentações' })).toContainText('Prescrição');
  });
});
