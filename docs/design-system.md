# Design system Elofy

## Marca

Logo oficial em `apps/frontend/public/brand/logo.jpg`. O nome **Elofy** é sinal de hero; o dourado da marca é a cor de ação.

## Tokens

| Token          | Hex       | Uso              |
| -------------- | --------- | ---------------- |
| background     | `#01010C` | fundo            |
| gold           | `#F0C048` | CTA / marca      |
| gold-highlight | `#F7BE4F` | hover            |
| gold-deep      | `#D89030` | borda / sombra   |
| arc            | `#48AEEE` | links / gráficos |
| arc-deep       | `#2877C9` | ativo            |
| ink            | `#F7F7FA` | texto            |

Definidos em CSS (`apps/frontend/src/styles/globals.css`) e em `@elofy/shared` (`BRAND_COLORS`).

## Desktop-first

O Tailwind 4 é mobile-first por padrão. No Elofy:

| Variante      | Media query           | Uso                                    |
| ------------- | --------------------- | -------------------------------------- |
| (sem prefixo) | base / desktop ≥ 1280 | layouts densos                         |
| `tablet:`     | `max-width: 1279px`   | painéis → abas/gavetas                 |
| `mobile:`     | `max-width: 767px`    | tabelas → cards / scroll + coluna fixa |

**Não misturar** `sm:`/`md:`/`lg:` com `tablet:`/`mobile:` no mesmo componente.

Alvo de toque mínimo: **44px** nas variantes menores. Playwright: 1440, 768, 390.

## Tipografia

Evitar Inter/Roboto/Arial como identidade. Fase 0 usa stack de sistema com peso expressivo; tipografia webfont própria pode entrar depois sem mudar os tokens.
