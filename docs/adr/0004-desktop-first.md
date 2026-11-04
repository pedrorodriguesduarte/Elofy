# ADR 0004 — CSS desktop-first

## Status

Aceito (Fase 0)

## Contexto

Produto denso (tabelas, painéis, gráficos). Tailwind é mobile-first por padrão.

## Decisão

Variantes custom `tablet:` e `mobile:` (`max-width`). Estilo base = desktop ≥ 1280px. Documentado em `docs/design-system.md`.

## Consequências

Layouts nascem densos; adaptação é explícita. Proibido misturar com `sm`/`md`/`lg` no mesmo componente.
