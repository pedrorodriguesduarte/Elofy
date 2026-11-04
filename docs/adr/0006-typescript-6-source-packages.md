# ADR 0006 — TypeScript 6 e pacotes internos por código-fonte

## Status

Aceito (correção da Fase 0, 2026-11-04)

## Contexto

O bootstrap usou TypeScript 7.0.2. O TS 7 não expõe mais a API de compilador em JavaScript, e duas ferramentas do projeto dependem dela:

- `tsup --dts` (geração de `.d.ts` dos pacotes) falhava no build;
- `typescript-eslint` recusa TS 7 ("does not support TS 7.0"), quebrando o lint.

Além disso, cada pacote interno precisava ser compilado antes de lint/test/typecheck dos apps.

## Decisão

1. Fixar **TypeScript 6.0.3** em todo o monorepo até o ecossistema suportar TS 7.
2. Pacotes internos (`shared`, `db`, `riot-client`, `api-client`) exportam `./src/index.ts` diretamente, sem build próprio.
3. Imports relativos **sem extensão** (`./hosts`, não `./hosts.js`), compatíveis com `moduleResolution: Bundler`, Vitest, tsx, tsup e Turbopack.
4. Apps Node (`backend`, `worker`) usam `tsup` com `noExternal: [/^@elofy\//]` para embutir os pacotes no bundle. O Next usa `transpilePackages`.

## Consequências

- Lint, typecheck e testes não dependem mais de `^build` no Turbo.
- Reavaliar TS 7 quando `typescript-eslint` anunciar suporte.
