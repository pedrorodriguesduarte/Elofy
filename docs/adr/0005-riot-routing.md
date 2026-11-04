# ADR 0005 — Roteamento Riot

## Status

Aceito

## Contexto

Doc oficial: plataforma (`br1`) vs regional (`americas`).

## Decisão

- League / summoner → `br1.api.riotgames.com` (MVP BR)
- Account / match-v5 → `americas.api.riotgames.com`
- Allowlist rígida de hosts em `@elofy/riot-client`

## Consequências

Expansão multi-região usa `PLATFORM_TO_REGIONAL` em `@elofy/shared`. ME1 permanece TODO até confirmação oficial.
