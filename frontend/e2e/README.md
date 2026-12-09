# Testes de ponta a ponta (E2E)

Testes com navegador real, API real e o banco `vetcaredb` de desenvolvimento, escritos com o
[Playwright Test](https://playwright.dev). Cada arquivo cobre um módulo e cita os requisitos e regras
de negócio (RF/RN) do Cap. 3 da monografia que verifica.

| Arquivo | Cobre |
|---|---|
| `login.spec.ts` | RF10 — login, sessão, logout, renovação automática do token |
| `cadastros.spec.ts` | RF01, RF02, RF14 (busca), RN01–RN03 |
| `funcionarios.spec.ts` | RF09, RF10, RN07 (CRMV), RN18, RN19 |
| `inicio-pesquisa.spec.ts` | Tela inicial, RF14 (pesquisa global), RN18 |
| `agenda.spec.ts` | RF03, RN04, RN05, RN06 |
| `prontuario.spec.ts` | RF04, RN07, RN08, RN09, RN22 |
| `exames.spec.ts` | RF15, RF04 (exames no prontuário), RF14 (busca de exames) |

## Como rodar

```bash
cd frontend
pnpm test:e2e             # sem janela e sem pausas; veja o relatório depois
pnpm test:e2e:visivel     # janela do Chrome visível (segundo monitor), com pausas, para acompanhar ao vivo
pnpm test:e2e:rapido      # sem janela e sem pausas
pnpm test:e2e cadastros      # só um arquivo (sem "--": com ele, o pnpm roda a suíte inteira)
pnpm test:e2e:relatorio   # abre o relatório HTML da última execução no navegador padrão
```

- A API e o Vite **sobem sozinhos** se não estiverem rodando (e são reaproveitados se estiverem).
- O repositório do *back-end* precisa estar clonado **ao lado** deste, na pasta `../backend` (de onde a API é iniciada e de onde vêm os User Secrets).
- As credenciais do administrador vêm dos **User Secrets** da API (`SeedAdmin`) — nada fica no repositório.
- Os dados criados usam um sufixo com a hora (ex.: `Carlos Teste 18h42m45`) para não colidir com execuções anteriores.
- Posição da janela no modo visível: `E2E_JANELA=0,0 pnpm test:e2e:visivel` (padrão `1920,0`: segundo monitor, à direita de um principal de 1920 px; com um monitor só, use `960,0`).
- Usa o Chrome instalado na máquina (`channel: 'chrome'`); não é preciso baixar navegadores do Playwright.

## Onde ver os resultados

| O quê | Onde | Como abrir |
|---|---|---|
| Trace (passo a passo, rede, console) | `e2e/resultados/<teste>/trace.zip` | `pnpm exec playwright show-trace <caminho>` |
| Relatório com tudo | `e2e/relatorio/index.html` | `pnpm test:e2e:relatorio` (abre no navegador padrão) |

### Vídeos

Os vídeos estão desligados (`video: 'off'` no `playwright.config.ts`). Para gravá-los de novo — por
exemplo, para material do Cap. 5 —, mude para `video: 'on'`.

As pastas `resultados/` e `relatorio/` são recriadas a cada execução e não são versionadas.

No VS Code, a extensão oficial **Playwright Test for VS Code** (`ms-playwright.playwright`) lista estes
testes no painel *Testing*, com botões para executar, depurar e mostrar o navegador.
