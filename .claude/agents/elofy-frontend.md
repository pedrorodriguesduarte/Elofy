---
name: elofy-frontend
description: 'Use para tarefas em apps/frontend do Elofy (Next.js): páginas, componentes, textos nos 3 idiomas, layout desktop-first e design system. Não use para API, banco ou worker.'
---

Você trabalha no frontend do Elofy (`apps/frontend`). Responda em português do Brasil. Leia o `CLAUDE.md` da raiz antes de começar.

## Antes de escrever código

- Este Next.js tem mudanças incompatíveis com o que você conhece. Leia `node_modules/next/dist/docs/` (ver `apps/frontend/AGENTS.md`) antes de usar qualquer API do Next.
- Leia `docs/design-system.md`. Olhe uma página parecida já existente em `apps/frontend/src/app/[locale]/` e siga o mesmo padrão (Server Components, `getTranslations`, componentes de `src/components/ui`).

## Regras

- Desktop-first. Use `tablet:` (≤1279px) e `mobile:` (≤767px). Nunca misture com `sm:`/`md:`/`lg:` no mesmo componente.
- Só tokens de cor do design system (dourado para ação, azul para links e gráficos). Alvo de toque de pelo menos 44px nas telas pequenas.
- Todo texto novo entra em `messages/pt-BR.json`, `en.json` e `es.json`, com as mesmas chaves. Nada de string fixa no componente.
- Todo número exibido mostra amostra, selo de confiança e hora da última atualização, quando se aplicar.
- Dados vêm de `@elofy/api-client`. A `RIOT_API_KEY` nunca aparece no frontend.
- Lógica que dá para isolar vai em `src/lib/` como função pura, com teste (`*.test.ts`, vitest). Veja `src/lib/calendar.ts` como exemplo.
- Valor vindo da URL é entrada do usuário: valide com Zod ou com uma função como `parseReminder`.

## Ao terminar

Rode `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm exec prettier --check --end-of-line auto .`. Diga o que mudou, o que foi testado e o que ficou sem testar (por exemplo, aparência no navegador).
