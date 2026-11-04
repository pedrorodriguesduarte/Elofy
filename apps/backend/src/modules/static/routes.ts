import {
  type AppLocale,
  itemsResponseSchema,
  runesResponseSchema,
  spellsResponseSchema,
  staticQuerySchema,
} from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { loadCatalog } from '../stats/catalog';

const num = (v: unknown) => (typeof v === 'number' ? v : null);
const nums = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : [];
const str = (v: unknown) => (typeof v === 'string' ? v : null);

/** Catálogo estático real do Data Dragon: itens, runas e feitiços. */
export const staticRoutes =
  (deps: AppDeps): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/items',
      {
        schema: {
          tags: ['meta'],
          summary: "Itens compráveis do Summoner's Rift (Data Dragon)",
          querystring: staticQuerySchema,
          response: { 200: itemsResponseSchema },
        },
      },
      async (request) => {
        const catalog = await loadCatalog(requireDb(deps), request.query.locale as AppLocale);
        const items = catalog
          .list('item')
          .filter(
            (i) =>
              i.meta.summonersRift === true &&
              i.meta.purchasable === true &&
              i.meta.inStore !== false &&
              !i.meta.requiredChampion,
          )
          .map((i) => ({
            id: i.id,
            name: i.name,
            image: i.image,
            plaintext: i.description,
            details: str(i.meta.details),
            tags: i.tags,
            goldTotal: num(i.meta.goldTotal),
            from: nums(i.meta.from),
            into: nums(i.meta.into),
            depth: num(i.meta.depth) ?? 1,
          }))
          // Remove duplicatas de nome (o Data Dragon repete itens de modos especiais).
          .filter((i, idx, all) => all.findIndex((o) => o.name === i.name) === idx)
          .sort((a, b) => (b.goldTotal ?? 0) - (a.goldTotal ?? 0));
        return { version: catalog.version, items };
      },
    );

    app.get(
      '/v1/runes',
      {
        schema: {
          tags: ['meta'],
          summary: 'Árvores de runas (Data Dragon)',
          querystring: staticQuerySchema,
          response: { 200: runesResponseSchema },
        },
      },
      async (request) => {
        const catalog = await loadCatalog(requireDb(deps), request.query.locale as AppLocale);
        const runes = catalog.list('rune');
        const trees = catalog
          .list('rune_style')
          .sort((a, b) => a.id - b.id)
          .map((style) => {
            const mine = runes.filter((r) => r.meta.styleId === style.id);
            const rowCount = Math.max(0, ...mine.map((r) => num(r.meta.row) ?? 0)) + 1;
            return {
              id: style.id,
              name: style.name,
              image: style.image,
              rows: Array.from({ length: rowCount }, (_, row) =>
                mine
                  .filter((r) => num(r.meta.row) === row)
                  .map((r) => ({
                    id: r.id,
                    name: r.name,
                    image: r.image,
                    description: r.description,
                    details: str(r.meta.details),
                  })),
              ),
            };
          });
        return { version: catalog.version, trees };
      },
    );

    app.get(
      '/v1/spells',
      {
        schema: {
          tags: ['meta'],
          summary: 'Feitiços de invocador (Data Dragon)',
          querystring: staticQuerySchema,
          response: { 200: spellsResponseSchema },
        },
      },
      async (request) => {
        const catalog = await loadCatalog(requireDb(deps), request.query.locale as AppLocale);
        const spells = catalog
          .list('spell')
          .map((s) => ({
            id: s.id,
            name: s.name,
            image: s.image,
            description: s.description,
            modes: Array.isArray(s.meta.modes) ? (s.meta.modes as string[]) : [],
          }))
          .filter((s) => s.modes.includes('CLASSIC'))
          .sort((a, b) => a.name.localeCompare(b.name));
        return { version: catalog.version, spells };
      },
    );
  };
