import { expect, type Page, test } from '@playwright/test';
import {
  criarConsulta,
  criarFuncionario,
  criarPaciente,
  criarResponsavel,
  tokenAdmin,
} from './apoio/api';
import { admin, entrar, sufixo, toast } from './apoio/utilitarios';

// RF15 — exames laboratoriais e de imagem (protótipos "Solicitar exame" e "Exames"): solicitação pelo
// veterinário, resultado com parâmetros e arquivo, interpretação, vínculo com o prontuário (RF04),
// cancelamento com motivo e busca (RF14).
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

const PDF_VALIDO = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

const tokenDaPagina = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('vetcare_auth_token') ?? '{}').accessToken);

test.describe('Exames', () => {
  const id = sufixo();
  const paciente = `Rex Exame ${id}`;
  const tutorNome = `Tutor Exame ${id}`;
  const vet = {
    nome: `Dr. Exame ${id}`,
    email: `exame.vet.${id}@vetcare.dev`,
    senha: 'Vet2026abc',
  };
  const atendente = {
    nome: `Atendente Exame ${id}`,
    email: `exame.atend.${id}@vetcare.dev`,
    senha: 'Atd2026abc',
  };
  let prontuarioId = 0;
  let hemogramaId = 0;

  const detalhe = (page: Page) => page.getByRole('region', { name: 'Detalhe do exame' });
  const lista = (page: Page) => page.getByRole('region', { name: 'Lista de exames' });

  test.beforeAll(async ({ request }) => {
    const token = await tokenAdmin(request);
    const tutor = await criarResponsavel(request, token, tutorNome);
    const animalId = (await criarPaciente(request, token, tutor.id, paciente)).id;
    const veterinarioId = (
      await criarFuncionario(request, token, { ...vet, perfil: 'Veterinario' })
    ).id;
    await criarFuncionario(request, token, { ...atendente, perfil: 'Atendente' });

    // Atendimento em andamento: consulta de hoje com o prontuário aberto pelo veterinário.
    const agora = brasilia(5);
    const consulta = await criarConsulta(request, token, {
      animalId,
      veterinarioId,
      dataHora: `${agora.data}T${agora.hora}:00`,
    });
    const login = await request.post('/api/Auth/login', {
      data: { email: vet.email, senha: vet.senha },
    });
    const tokenVet = (await login.json()).accessToken as string;
    const prontuario = await request.post('/api/Prontuarios', {
      data: { consultaId: consulta.id },
      headers: { Authorization: `Bearer ${tokenVet}` },
    });
    expect(prontuario.status()).toBe(201);
    prontuarioId = (await prontuario.json()).id;
  });

  test('veterinário solicita exame pela tela de exames', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);

    await test.step('bloco "Exames" da tela inicial abre o módulo', async () => {
      await page
        .getByRole('navigation', { name: 'Módulos do sistema' })
        .getByRole('link', { name: 'Exames' })
        .click();
      await expect(page).toHaveURL('/exames');
      const indicadores = page.getByRole('region', { name: 'Indicadores de exames' });
      for (const rotulo of ['Total este mês', 'Aguardando', 'Concluídos', 'Alterados'])
        await expect(indicadores).toContainText(rotulo);
    });

    await page.getByRole('link', { name: '+ Solicitar exame' }).click();
    await expect(page.getByRole('heading', { name: 'Solicitar exame' })).toBeVisible();
    // Solicitante = veterinário logado.
    await expect(page.getByRole('main').getByText(vet.nome)).toBeVisible();

    await test.step('validação: paciente e tipo de exame obrigatórios', async () => {
      await page.getByRole('button', { name: 'Enviar solicitação' }).click();
      await expect(page.getByText('Selecione o paciente.')).toBeVisible();
      await expect(page.getByText('Escolha o tipo de exame.')).toBeVisible();
    });

    await page.getByLabel(/^Paciente/).fill(paciente);
    await page
      .getByRole('list', { name: 'Pacientes encontrados' })
      .getByRole('button', { name: new RegExp(paciente) })
      .click();
    await page.getByRole('radio', { name: 'Hemograma completo' }).check();
    await page.getByRole('radio', { name: 'Urgente' }).check();
    await page.getByLabel('Previsão de resultado').selectOption({ label: '24 horas' });
    await page.getByLabel(/Hipótese diagnóstica/).fill('Suspeita de anemia');
    await page.getByRole('button', { name: 'Enviar solicitação' }).click();

    await expect(toast(page)).toContainText(`Hemograma completo solicitado para ${paciente}.`);
    await expect(page).toHaveURL(/\/exames\?id=\d+/);
    hemogramaId = Number(new URL(page.url()).searchParams.get('id'));
    await expect(detalhe(page).getByRole('heading', { name: 'Hemograma completo' })).toBeVisible();
    await expect(detalhe(page)).toContainText('Aguardando');
    await expect(detalhe(page)).toContainText('Urgente');
    await expect(detalhe(page)).toContainText('Suspeita de anemia');
    await expect(detalhe(page)).toContainText('Previsão do resultado');
  });

  test('atendente registra o resultado e anexa o PDF do laboratório', async ({ page }) => {
    await entrar(page, atendente.email, atendente.senha);

    await test.step('solicitar é exclusivo do veterinário (tela e API)', async () => {
      const resposta = await page.request.post('/api/Exames', {
        data: {
          animalId: 1,
          tipo: 'Hemograma completo',
          categoria: 'Laboratorial',
          prioridade: 'Normal',
        },
        headers: { Authorization: `Bearer ${await tokenDaPagina(page)}` },
      });
      expect(resposta.status()).toBe(403);
      await page.goto(`/exames?id=${hemogramaId}`);
      await expect(detalhe(page)).toContainText(paciente);
      await expect(page.getByRole('link', { name: '+ Solicitar exame' })).toHaveCount(0);
    });

    await test.step('arquivo que não é PDF/imagem de verdade é recusado', async () => {
      await detalhe(page)
        .getByLabel('Arquivo do resultado')
        .setInputFiles({
          name: 'falso.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('MZ isto não é um PDF'),
        });
      await expect(toast(page)).toContainText('Envie o resultado em PDF, JPG ou PNG.');
    });

    await test.step('anexa o PDF do resultado', async () => {
      await detalhe(page).getByLabel('Arquivo do resultado').setInputFiles({
        name: 'hemograma.pdf',
        mimeType: 'application/pdf',
        buffer: PDF_VALIDO,
      });
      await expect(toast(page)).toContainText('Arquivo anexado.');
      await expect(
        detalhe(page).getByRole('list', { name: 'Arquivos do resultado' }),
      ).toContainText('hemograma.pdf');
    });

    await test.step('registra os parâmetros com a hemoglobina abaixo da referência', async () => {
      await detalhe(page)
        .getByRole('button', { name: /Registrar resultado/ })
        .click();
      // Linhas sugeridas para o hemograma: Eritrócitos, Hemoglobina, Hematócrito, Leucócitos…
      await expect(detalhe(page).getByLabel('Parâmetro 2', { exact: true })).toHaveValue(
        'Hemoglobina',
      );
      const valores = ['3,2 M/µL', '8,1 g/dL', '24%', '12.400/µL', '78%', '210.000/µL'];
      for (const [i, valor] of valores.entries())
        await detalhe(page)
          .getByLabel(`Resultado ${i + 1}`, { exact: true })
          .fill(valor);
      await detalhe(page).getByLabel('Status 2', { exact: true }).selectOption('Baixo');
      await detalhe(page).getByLabel('Laudo').fill('Anemia moderada.');
      await detalhe(page)
        .getByRole('button', { name: /Salvar resultado/ })
        .click();
      await expect(toast(page)).toContainText('Resultado registrado.');
    });

    await expect(detalhe(page).locator('header')).toContainText('Alterado');
    const tabela = detalhe(page).getByRole('table');
    await expect(tabela.getByRole('row', { name: /Hemoglobina/ })).toContainText('Baixo');
    await expect(detalhe(page)).toContainText(`registrado por ${atendente.nome}`);
    // Interpretação é do veterinário.
    await expect(detalhe(page)).toContainText('Ainda não interpretado por um veterinário.');
  });

  test('veterinário filtra os alterados, interpreta e abre o arquivo', async ({ page }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto('/exames');

    await lista(page).getByRole('button', { name: 'Alterados' }).click();
    await lista(page).getByRole('searchbox').fill(paciente);
    // Depois do debounce, só o exame deste paciente continua na lista.
    const itens = lista(page).getByRole('listitem');
    await expect(itens).toHaveCount(1);
    await expect(itens.first()).toContainText(paciente);
    await expect(itens.first()).toContainText('Alterado');
    await itens.first().getByRole('button').click();

    await detalhe(page)
      .getByRole('textbox', { name: 'Interpretação' })
      .fill('Anemia regenerativa. Repetir em 7 dias.');
    await detalhe(page)
      .getByRole('button', { name: /Salvar interpretação/ })
      .click();
    await expect(toast(page)).toContainText('Interpretação salva.');
    await expect(detalhe(page)).toContainText(vet.nome);

    await test.step('depois de concluído, o anexo não pode ser removido', async () => {
      await expect(detalhe(page).getByRole('button', { name: /Remover hemograma/ })).toHaveCount(0);
    });

    await test.step('abre o PDF numa nova aba (servido só pela API autenticada)', async () => {
      const [aba] = await Promise.all([
        page.context().waitForEvent('page'),
        detalhe(page).getByRole('button', { name: 'Abrir' }).click(),
      ]);
      await expect.poll(() => aba.url()).toMatch(/^blob:/);
      await aba.close();
    });
  });

  test('RF04: exame solicitado no atendimento aparece no prontuário; cancelamento com motivo', async ({
    page,
  }) => {
    await entrar(page, vet.email, vet.senha);
    await page.goto(`/prontuarios/${prontuarioId}`);

    const secaoExames = page.locator('section', {
      has: page.getByRole('heading', { name: 'Exames' }),
    });
    await secaoExames.getByRole('link', { name: '+ Solicitar exame' }).click();
    await expect(page.getByText('atendimento em andamento')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Trocar' })).toHaveCount(0); // paciente fixo

    await page.getByRole('radio', { name: /Imagem/ }).check();
    await page.getByRole('radio', { name: 'Raio-X' }).check();
    await page.getByRole('button', { name: 'Enviar solicitação' }).click();
    await expect(page).toHaveURL(`/prontuarios/${prontuarioId}`);
    await expect(secaoExames).toContainText('Raio-X');
    await expect(secaoExames).toContainText('Aguardando');

    await secaoExames.getByRole('link', { name: 'Raio-X' }).click();
    await expect(detalhe(page)).toContainText('Ver prontuário');
    await detalhe(page).getByRole('button', { name: 'Cancelar solicitação' }).click();
    const dialogo = page.getByRole('dialog');
    await dialogo.getByRole('button', { name: 'Cancelar exame' }).click();
    await expect(dialogo.getByText('Informe o motivo do cancelamento.')).toBeVisible();
    await dialogo
      .getByLabel(/^Motivo do cancelamento/)
      .fill('Tutor optou por fazer em outra clínica.');
    await dialogo.getByRole('button', { name: 'Cancelar exame' }).click();

    await expect(toast(page)).toContainText('Solicitação cancelada.');
    await expect(detalhe(page).locator('header')).toContainText('Cancelado');
    await expect(detalhe(page)).toContainText('Tutor optou por fazer em outra clínica.');
    await expect(detalhe(page).getByRole('button', { name: /Registrar resultado/ })).toHaveCount(0);
  });

  test('RF14: pesquisa global por exames e aba "Exames" do paciente', async ({ page }) => {
    await entrar(page, admin().email, admin().senha);
    await page.goto(`/pesquisa?q=${encodeURIComponent(paciente)}&categoria=exames`);
    const resultados = page.getByRole('region', { name: 'Resultados' });
    await expect(resultados).toContainText('Hemograma completo');
    await expect(resultados).toContainText('Alterado');
    await expect(page.getByRole('region', { name: 'Detalhe' })).toContainText(
      'Anemia regenerativa',
    );

    await page.getByRole('button', { name: /Pacientes/ }).click();
    const painel = page.getByRole('region', { name: 'Detalhe' });
    await painel.getByRole('tab', { name: 'Exames' }).click();
    await expect(painel.getByRole('list', { name: 'Exames' })).toContainText('Hemograma completo');
  });
});
