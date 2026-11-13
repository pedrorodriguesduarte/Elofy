# Elofy: instruções para o agente

Responda sempre em português do Brasil. Comentários de código e mensagens de commit em português, no estilo do histórico (`feat(escopo): ...`, `fix(escopo): ...`).

## O que é

Site de estatísticas e evolução para League of Legends, com foco no servidor BR. Todo número mostra a **amostra**, um **selo de confiança** e a **hora da última atualização**. Os dados são reais (Data Dragon, API da Riot, Leaguepedia). Nunca invente dado nem use valor fixo no lugar de dado real.

Elofy não é endossado pela Riot Games. Mantenha o aviso do README e do rodapé.

## Onde olhar antes de mexer

- `docs/plan.md`: fases e próximos passos. `docs/architecture.md`: pacotes e pipeline. `docs/data-model.md`: banco.
- `docs/security.md`: checklist de segurança. `docs/design-system.md`: cores, breakpoints, tipografia.
- `docs/adr/`: decisões já tomadas. Não contradiga um ADR sem propor um novo.
- `docs/runbook.md` e `docs/riot-api-key.md`: operação e chave da Riot.

## Estrutura

Monorepo pnpm + Turborepo.

- `apps/frontend` (Next.js), `apps/backend` (Fastify + Zod), `apps/worker` (BullMQ).
- `packages/shared` (schemas Zod, Wilson e selo, tokens), `db` (Drizzle), `riot-client`, `api-client`, `config`, `esports`.
- A API **não** calcula estatística em tempo real: ela lê as tabelas que o worker grava.

## Comandos

- `pnpm install`; `docker compose up -d postgres redis`; `pnpm dev` (site :3000, API :4000, worker :4001).
- `pnpm sync:static`, `pnpm sync:esports`, `pnpm sync:roles`: carga inicial de dados.
- **Antes de dar uma tarefa por pronta:** `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm test:int` verdes. Rode também `pnpm format:check`.

## Convenções de código

- TypeScript **6.0.3** fixo (ADR 0006). Não atualize para o TS 7.
- Pacotes internos são consumidos pelo código-fonte. Imports relativos **sem extensão** (`./hosts`, não `./hosts.js`).
- Toda rota da API valida entrada e saída com Zod. Toda resposta da Riot é validada com Zod antes do uso.
- SQL só pelo Drizzle (parametrizado). Parâmetros de path com `encodeURIComponent`.
- Um job do worker é idempotente. Lógica pura fica em `apps/worker/src/pipeline/`, para testar sem banco.
- O frontend usa o Next.js desta versão, que tem mudanças incompatíveis. Leia `node_modules/next/dist/docs/` antes de escrever código de Next (ver `apps/frontend/AGENTS.md`).

## Segurança (não negociável)

- `RIOT_API_KEY` nunca vai ao frontend, ao log nem ao repositório. Nunca commite `.env`.
- Mantenha a allowlist de hosts do `@elofy/riot-client` (anti-SSRF).
- PUUID sempre mascarado nos logs (`maskPuuid`).
- Qualquer mudança que adicione rota, login ou dado de usuário deve atualizar `docs/security.md`.

## Design

- Desktop-first. Variantes `tablet:` (≤1279px) e `mobile:` (≤767px). **Não misture** `sm:`/`md:`/`lg:` com elas no mesmo componente.
- Use os tokens (dourado da marca para ação, azul para links e gráficos). Nada de cor solta.
- Alvo de toque de pelo menos 44px nas variantes menores. Conferir em 1440, 768 e 390 px.
- Textos da interface em português (padrão), inglês e espanhol. Não deixe string fixa fora do sistema de idiomas.

## Como trabalhar

1. **Uma tarefa por vez**, ligada a uma issue, **sempre em uma branch própria**. Nunca commite direto na `main`.
   - Antes de começar: `git fetch origin` e crie a branch a partir da `main` atualizada: `git checkout -b feat/<assunto> origin/main` (ou `fix/`, `docs/`, `chore/`).
   - O motivo: o Luiz, o Pedro e os agentes trabalham ao mesmo tempo. Cada um na sua branch para ninguém sobrescrever o commit do outro.
   - Antes de enviar: `git fetch origin` e `git rebase origin/main` (ou merge), rode os checks e resolva conflito na sua branch.
   - **Nunca** `git push --force` e nunca reescreva commit de outra pessoa. Se o push for recusado, atualize a sua branch, não force.
   - O trabalho entra na `main` por pull request com `Refs #<issue>` na descrição. Depois de mesclado, a branch pode ser apagada.
2. Leia o código e os docs relevantes, depois proponha um plano curto **antes** de editar. Espere o ok para mudanças grandes.
3. Mudanças pequenas e revisáveis. Teste novo para comportamento novo.
4. Só faça commit, push ou abra PR quando o Luiz pedir. Nunca pule hooks (`--no-verify`).
5. Ações com efeito fora da máquina (criar issue, abrir PR, comentar, rodar com chave real da Riot) pedem confirmação antes.
6. Se algo no código contradisser estes docs, avise em vez de escolher em silêncio.
7. Ao terminar, diga o que mudou, o que foi testado e o que ficou de fora. Na issue, comente a mesma coisa e troque o rótulo (`a fazer`, `fazendo`, `revisão`, `entregue`). Não feche só com "entregue". Ver `docs/kanban.md`.

## Agentes e perguntas

Os agentes ficam em `.claude/agents/`. Para uma pergunta que ninguém sabe responder sozinho ("já existe?", "dá para usar essa fonte?", "vale a pena?"), use o comando `/elofy-responder`: ele escolhe os especialistas, roda em paralelo, **verifica** as conclusões e devolve a resposta com o nível de evidência.

| Agente                                           | Para quê                                                      |
| ------------------------------------------------ | ------------------------------------------------------------- |
| `elofy-pesquisador-mercado`                      | Concorrentes e "isso já existe?" (só leitura, na web)         |
| `elofy-pesquisador-dados`                        | Fontes de dados, limites, licença e termos                    |
| `elofy-produto`                                  | Hipóteses, perguntas para jogadores reais, rascunhos de issue |
| `elofy-verificador`                              | Tenta refutar as afirmações de outros agentes                 |
| `elofy-frontend`, `elofy-backend`, `elofy-dados` | Trabalho de código em cada área                               |
| `elofy-revisor`                                  | Revisa uma mudança pronta (só leitura)                        |

Regras: agente nenhum cria issue, comenta, abre PR ou usa a `RIOT_API_KEY` por conta própria. Afirmação sem fonte vira "não verificado". Site que bloqueia a leitura automatizada (403) precisa de um humano no navegador.

## Backlog atual

**Comece pela issue fixada #91** ("o que falta", atualizada a cada rodada grande). O backlog vive no quadro do GitHub, não neste arquivo (uma lista aqui envelhece). Veja `docs/kanban.md` e as issues por rótulo: `a fazer`, `fazendo`, `revisão`, `entregue`. Comece por `gh issue list --label "a fazer"`.

Fases: `docs/plan.md`. As fases 0 a 5 estão entregues no código. O que falta é validar com dados reais: a `RIOT_API_KEY` nunca foi configurada, então não há partidas no banco (issue #30). Issues que vieram de simulação de personas são hipóteses: valide com jogadores reais antes de priorizar.
