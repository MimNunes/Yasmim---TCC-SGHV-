# Banco de demonstração

Scripts para montar um banco com dados fictícios e realistas (nomes dos protótipos: Rex, Maria da Silva,
Dr. Carlos Mendes…), usado nas capturas de tela da monografia (Cap. 5) e na apresentação do sistema.
O banco de desenvolvimento (`vetcaredb`) fica cheio de registros dos testes E2E; por isso a demonstração
usa um banco separado, `vetcaredb_demo`.

Os acessos de demonstração (administradora, veterinários, atendente e tutora) estão em `acessos.ts`.
Valem só para esse banco.

## Montar do zero

No PowerShell, a partir da raiz do repositório:

```powershell
# 1. Apagar o banco de demonstração anterior, se existir, e criar um novo com as migrations
sqlcmd -S . -E -C -Q "IF DB_ID('vetcaredb_demo') IS NOT NULL BEGIN ALTER DATABASE vetcaredb_demo SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE vetcaredb_demo; END"
cd backend/VetCareApi
dotnet ef database update --connection "Server=.;Database=vetcaredb_demo;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True"

# 2. Subir a API apontando para o banco de demonstração (deixe rodando)
$env:ConnectionStrings__DefaultConnection = "Server=.;Database=vetcaredb_demo;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True"
dotnet run --launch-profile https

# 3. Em outro terminal: subir o front-end e cadastrar os dados
cd frontend
pnpm dev
node scripts/demo/semear-demo.ts
```

O script cria consultas e atendimentos **no dia em que é executado** (a partir do horário atual). Rode-o de
manhã ou à tarde: perto da meia-noite, os horários de hoje acabam.

## Outros scripts

| Script | O que faz |
|---|---|
| `capturar-telas.ts` | Captura as telas usadas no Cap. 5 em `Latex/imagens/Telas/` |
| `medir-desempenho.ts` | Mede o tempo de resposta da API e das telas (RNF01) |
| `verificar-navegadores.ts` | Abre as principais telas no Edge e no Firefox (RNF04) |

> Não rode os testes E2E com a API apontando para o banco de demonstração: eles cadastram dados de teste.
