import { execSync } from 'node:child_process';

// Lê as credenciais do administrador de desenvolvimento dos User Secrets da API,
// para que nenhuma senha fique no repositório. Variáveis de ambiente têm prioridade.
export default function globalSetup() {
  if (process.env.E2E_ADMIN_EMAIL && process.env.E2E_ADMIN_SENHA) return;

  const saida = execSync('dotnet user-secrets list --project ../backend/VetCareApi', {
    encoding: 'utf-8',
  });
  const segredo = (chave: string) =>
    saida
      .split(/\r?\n/)
      .find((linha) => linha.startsWith(`${chave} = `))
      ?.slice(chave.length + 3)
      .trim();

  const email = segredo('SeedAdmin:Email');
  const senha = segredo('SeedAdmin:Senha');
  if (!email || !senha) {
    throw new Error(
      'Credenciais do administrador não encontradas. Configure SeedAdmin nos User Secrets da API ' +
        '(backend/configurar-segredos.ps1) ou defina E2E_ADMIN_EMAIL e E2E_ADMIN_SENHA.',
    );
  }
  process.env.E2E_ADMIN_EMAIL = email;
  process.env.E2E_ADMIN_SENHA = senha;
}
