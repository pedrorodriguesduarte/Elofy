import { ddragonHost } from './hosts';
import { createResilientFetch } from './resilient-fetch';
import {
  ddragonChampionDetailSchema,
  ddragonChampionsSchema,
  ddragonItemsSchema,
  ddragonRunesSchema,
  ddragonSpellsSchema,
  ddragonVersionsSchema,
} from './schemas';

function assertSafe(version: string, locale: string) {
  if (!/^[\d.]+$/.test(version) || !/^[a-z]{2}_[A-Z]{2}$/.test(locale)) {
    throw new Error('Versão ou locale inválidos para Data Dragon');
  }
}

/** Data Dragon é estático, não conta no rate limit e não usa a chave Riot. */
export function createDdragonClient(
  fetchImpl?: typeof fetch,
  timeoutMs = 15_000,
  log?: (msg: string) => void,
) {
  const base = `https://${ddragonHost()}`;
  // Sem fetch injetado: usa o fetch resiliente (cai para DNS-over-HTTPS se o DNS local falhar).
  const resilient = fetchImpl ? null : createResilientFetch({ timeoutMs, ...(log ? { log } : {}) });

  async function getJson(path: string): Promise<unknown> {
    const url = `${base}${path}`;
    const response = resilient
      ? await resilient(url)
      : await fetchImpl!(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`Data Dragon HTTP ${response.status} em ${path}`);
    return response.json();
  }

  return {
    async latestVersion(): Promise<string> {
      const versions = ddragonVersionsSchema.parse(await getJson('/api/versions.json'));
      return versions[0] as string;
    },

    /** Todas as versões publicadas (mais nova primeiro). */
    async versions(): Promise<string[]> {
      return ddragonVersionsSchema.parse(await getJson('/api/versions.json'));
    },

    /** Ficha completa (habilidades, skins, lore) de um campeão pelo id do Data Dragon ("Ahri"). */
    async championDetail(version: string, locale: string, championSlug: string) {
      assertSafe(version, locale);
      if (!/^[A-Za-z0-9]{1,40}$/.test(championSlug)) throw new Error('Id de campeão inválido');
      return ddragonChampionDetailSchema.parse(
        await getJson(`/cdn/${version}/data/${locale}/champion/${championSlug}.json`),
      );
    },

    async champions(version: string, locale = 'pt_BR') {
      assertSafe(version, locale);
      return ddragonChampionsSchema.parse(
        await getJson(`/cdn/${version}/data/${locale}/champion.json`),
      );
    },

    async items(version: string, locale = 'pt_BR') {
      assertSafe(version, locale);
      return ddragonItemsSchema.parse(await getJson(`/cdn/${version}/data/${locale}/item.json`));
    },

    async summonerSpells(version: string, locale = 'pt_BR') {
      assertSafe(version, locale);
      return ddragonSpellsSchema.parse(
        await getJson(`/cdn/${version}/data/${locale}/summoner.json`),
      );
    },

    async runes(version: string, locale = 'pt_BR') {
      assertSafe(version, locale);
      return ddragonRunesSchema.parse(
        await getJson(`/cdn/${version}/data/${locale}/runesReforged.json`),
      );
    },
  };
}

export type DdragonClient = ReturnType<typeof createDdragonClient>;
