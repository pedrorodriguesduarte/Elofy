# ADR 0003 — Fonte de calendário esports

## Status

Aceito (implementação na Fase 4)

## Contexto

Precisamos de agenda de LCK/LPL/LEC/LCS/CBLOL/Worlds/MSI com termos claros.

## Decisão

Primária: Leaguepedia Cargo (CC BY-SA, atribuição). Isolar atrás de `EsportsCalendarSource` com cache Redis + fallback Postgres. Não usar a chave embutida de `esports-api.lolesports.com`.

## Consequências

Rate limit agressivo → sync espaçado. Adapter trocável se a Riot publicar API oficial de esports.
