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

## Componentes e bibliotecas

Escolha e números em [ADR 0008](adr/0008-bibliotecas-de-interface.md).

| Precisa de…                      | Use                                                  | Onde está                               |
| -------------------------------- | ---------------------------------------------------- | --------------------------------------- |
| Botão ou link com cara de botão  | `buttonClass({ variant, size })` (cva)               | `components/ui/button.tsx`              |
| Ícone de interface               | `lucide-react` (com `aria-hidden` quando decorativo) | —                                       |
| Ajuda ao passar o mouse ou focar | `<Hint label>` (Radix Tooltip)                       | `components/ui/hint.tsx`                |
| Janela modal                     | Radix Dialog                                         | `components/layout/command-palette.tsx` |
| Aviso curto                      | `toast()` do `sonner`                                | `components/calendar/copy-link.tsx`     |
| Entrada suave de seção           | `<Reveal>` (motion)                                  | `components/ui/reveal.tsx`              |
| Imagem do Data Dragon            | `RiotImage` / `AssetIcon` (com plano B)              | `components/ui/riot-image.tsx`          |
| Filtro                           | `FilterMenu` (link, sem JS)                          | `components/filters/filter-menu.tsx`    |

Regras: nada de kit com tema próprio; estilize com os tokens; respeite `prefers-reduced-motion`; o caminho sem JavaScript continua existindo.
