# ADR 0002 — Drizzle ORM

## Status

Aceito (Fase 0)

## Contexto

Agregações SQL, upsert idempotente, chaves compostas.

## Decisão

Drizzle ORM + drizzle-kit migrations. Schema em `packages/db`.

## Consequências

SQL explícito e tipado. Prisma 8 ainda estava em RC na data do bootstrap.
