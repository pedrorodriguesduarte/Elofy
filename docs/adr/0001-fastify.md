# ADR 0001 — Fastify como API

## Status

Aceito (Fase 0)

## Contexto

API de leitura sobre agregados + busca de invocador. Contrato Zod compartilhado.

## Decisão

Fastify 5 + Zod (`fastify-type-provider-zod` na Fase 2) + Swagger gerado.

## Consequências

Menos boilerplate que Nest; contrato único em `packages/shared`. Sem DI container pesado.
