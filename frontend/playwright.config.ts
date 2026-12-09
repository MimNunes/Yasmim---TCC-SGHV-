import { defineConfig } from '@playwright/test';

// Testes de ponta a ponta (E2E): navegador real + API real + banco vetcaredb.
// Ver frontend/e2e/README.md para como rodar e onde ficam traces e relatório.

// Sem janela e sem pausas por padrão: o acompanhamento é pelo relatório HTML (trace e capturas de cada
// teste). Vídeos desligados (19/11/2026, a pedido da autora).
// E2E_VISIVEL=1 abre a janela do Chrome com pausas, para acompanhar ao vivo
// (posição em E2E_JANELA, padrão: segundo monitor, x = 1920). E2E_RAPIDO=1 força o modo sem janela.
const rapido = !!process.env.E2E_RAPIDO;
const visivel = !!process.env.E2E_VISIVEL && !rapido;
const [x, y] = (process.env.E2E_JANELA ?? '1920,0').split(',');
const largura = 960;
const altura = 1000;

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/resultados',
  // Os testes compartilham o mesmo banco e criam dados com sufixo único; em série fica mais fácil de acompanhar.
  workers: 1,
  fullyParallel: false,
  timeout: 90_000,
  // 20 s: API, banco, Vite e navegador rodam na mesma máquina; com ela carregada, o fim da suíte
  // chegou a ter gravações de 5 s (login com hash de senha incluso), e 10 s gerava falhas intermitentes.
  expect: { timeout: 20_000 },
  reporter: [['list'], ['html', { outputFolder: './e2e/relatorio', open: 'never' }]],
  globalSetup: './e2e/apoio/globalSetup.ts',

  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome', // Chrome instalado na máquina: dispensa o download de navegadores do Playwright
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    headless: !visivel,
    viewport: { width: largura, height: altura - 120 },
    launchOptions: {
      slowMo: visivel ? 250 : 0,
      args: [`--window-position=${x},${y}`, `--window-size=${largura},${altura}`],
    },
    video: 'off',
    trace: 'on',
    screenshot: 'on',
  },

  // Sobe a API e o front-end se ainda não estiverem rodando (reaproveita se já estiverem).
  webServer: [
    {
      command: 'dotnet run --launch-profile https --project ../backend/VetCareApi',
      url: 'https://localhost:7285/openapi/v1.json',
      ignoreHTTPSErrors: true,
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command: 'pnpm dev',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
