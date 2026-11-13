# Segurança

Checklist alinhado a OWASP Top 10 e ASVS. Itens marcados com a fase em que entram.

## Segredos e configuração

- [x] Fase 0: `.env` no `.gitignore`; `.env.example` sem segredos reais
- [x] Fase 0: validação Zod na subida (backend/worker)
- [x] Fase 0: secret scanning (Gitleaks) no CI
- [x] Fase 0: `RIOT_API_KEY` nunca no frontend
- [x] Fase 1: rotação de chave e resposta a vazamento no runbook

## Entrada / dados

- [x] Fase 0: Zod em respostas de health
- [x] Fase 2: Zod em toda rota de API que recebe parâmetros (`querystring`/`params` em `apps/backend/src/modules/*/routes.ts`; `health` e as rotas de `meta` sem parâmetros não leem entrada). `GET /v1/champions/:slug/pro-games` lê só o placar público já gravado; não recebe PUUID nem chave da Riot. `GET /v1/matches/:matchId` devolve os dez jogadores da partida (nome público, campeão, farm, dano, itens, trinket e runas) e não inclui PUUID.
- [x] Fase 0: SQL via Drizzle (parametrizado) — schema inicial
- [x] Fase 0: allowlist de hosts Riot (`@elofy/riot-client`) anti-SSRF
- [x] Fase 1: toda resposta da Riot validada com Zod antes de usar
- [x] Fase 1: parâmetros de path codificados (`encodeURIComponent`); versão/locale do Data Dragon validados
- [ ] Fase 3: proteção IDOR em recursos de usuário autenticado

## Transporte / headers

- [x] Fase 0: Helmet no Fastify
- [x] Fase 0: CORS allowlist
- [x] Fase 0: rate limit básico na API
- [x] Fase 0: body limit + timeouts
- [x] Fase 2: CSP com nonce no Next, aplicada em cada resposta (`apps/frontend/src/proxy.ts`). **A validar em produção**: verificado só no código
- [x] Fase 2: `GET /metrics` no worker (porta 4001), somente leitura. Devolve só contagens agregadas (partidas por região e hora, 429, 401/403, fila, idade da agregação) e os alertas, validado com Zod; sem PUUID nem chave. Falha responde `503 metrics_unavailable` sem detalhe. **A porta 4001 não pode ficar pública**: isolar na hospedagem (#55, a validar em produção)

## Autenticação (quando houver login)

- [ ] Cookies httpOnly + Secure + SameSite
- [ ] Argon2id
- [ ] CSRF
- [ ] OAuth / RSO (exige production key)
- [ ] JWT só se justificado

## Dependências e containers

- [x] Fase 0: `pnpm audit --audit-level=high` no CI
- [x] Fase 0: Dockerfiles multi-stage, usuário não-root
- [x] Fase 1: Dependabot (`.github/dependabot.yml`)
- [x] Fase 1: imagens finais só com `dist` + deps de produção; `.dockerignore` exclui `.env`

## Privacidade (LGPD)

- [x] Fase 0: página `/legal/privacy`. Desde a #54: política em pt, en e es pelo sistema de idiomas (dados lidos da Riot, cache, cookies, imagens do CDN da Riot, logs, direitos LGPD e GDPR). **Rascunho**: falta revisão jurídica, base legal, prazo de retenção (#57) e canal de contato
- [ ] Revisão jurídica da política e canal de contato publicado (antes do lançamento; exigido no pedido da chave de produção, #32)
- [x] Fase 0: logs com redação de segredos
- [x] Fase 1: PUUID redigido/mascarado nos logs do worker (`maskPuuid`)
- [x] Cookie `elofy-region`: só a sigla da última região escolhida (ex.: `KR`), `httpOnly`, `SameSite=Lax`, `Secure` em produção, 1 ano. Sem dado pessoal; gravado em `apps/frontend/src/proxy.ts` (issue #48). Entra na política de privacidade (#54)
- [ ] Fase 5+/login: exclusão de conta

## Testes de segurança no CI

- [x] Lint + audit + gitleaks + build
- [x] Fase 2+: testes de validação de entrada inválida nas rotas (400 padronizado): `tier-list`, `champions/:slug`, `meta/overview`, `items`, `runes` e `spells` em `apps/backend/src/app.test.ts`; `summoner` em `modules/summoner/routes.test.ts`; `esports`, `esports/calendar.ics` e `draft` em `integration/api.int.test.ts`
