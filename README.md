# SGHV — Sistema de Gerenciamento para Hospital Veterinário (VetCare)

Sistema *web* para gerenciamento clínico e administrativo de hospitais veterinários, desenvolvido como
Trabalho de Conclusão de Curso de Sistemas de Informação do IFES — Campus Serra.

- **Autora:** Yasmim da Silva Nunes
- **Orientador:** Prof. Dr. Richard Junior Manuel Godinez Tello

## Estrutura

| Pasta | Conteúdo |
|---|---|
| [`backend/`](backend/) | API REST em ASP.NET Core (.NET 10), Entity Framework Core e SQL Server |
| [`frontend/`](frontend/) | Interface em React 19 + TypeScript (Vite), para funcionários e tutores |

## Funcionalidades

Autenticação com perfis (administrador, veterinário, atendente e tutor), cadastros de responsáveis,
pacientes e funcionários, agenda de consultas, prontuário eletrônico, exames, receituário, vacinas,
internação e leitos, estoque, financeiro, área do tutor e direitos do titular (LGPD).

## Como executar

Requisitos: .NET SDK 10 ou superior, SQL Server (instância local), Node.js 20.19+ e pnpm.

```powershell
# API — https://localhost:7285/swagger
cd backend
powershell -ExecutionPolicy Bypass -File .\configurar-segredos.ps1   # chave JWT e administrador
cd VetCareApi
dotnet tool install --global dotnet-ef
dotnet ef database update
dotnet run --launch-profile https

# Interface — http://localhost:5173 (em outro terminal)
cd frontend
pnpm install
pnpm dev
```

Testes de ponta a ponta (Playwright): `pnpm test:e2e` na pasta `frontend` — ver
[`frontend/e2e/README.md`](frontend/e2e/README.md).
