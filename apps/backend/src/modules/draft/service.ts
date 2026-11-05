import { type Database } from '@elofy/db';
import {
  type AppLocale,
  type DamageProfile,
  type DraftResponse,
  type draftQuerySchema,
} from '@elofy/shared';
import { type z } from 'zod';
import { HttpError, notFound } from '../../lib/errors';
import { toStat } from '../champions/builds';
import { type Catalog, loadCatalog } from '../stats/catalog';
import { allPartitions, pickPartition } from '../stats/partition';
import { getAbilityTexts, getBuildOptions } from '../stats/repository';
import { itemAnswers, UTILITY_TEXT_LOCALE, utilityFromText } from './utility';
import {
  archetypeOf,
  isFinalItem,
  type ItemCandidate,
  pickBoots,
  scoreByAttributes,
} from './attributes';
import { damageProfile, scoreItem } from './scoring';

type Query = z.infer<typeof draftQuerySchema>;

/**
 * Diferencial "build adaptativa ao draft": reordena os itens que o elo realmente
 * constrói com esse campeão/função conforme o perfil do time inimigo.
 */
export async function getDraft(db: Database, q: Query): Promise<DraftResponse> {
  const catalog = await loadCatalog(db, q.locale as AppLocale);
  const resolve = (slug: string) => {
    const c = catalog.championBySlug(slug);
    if (!c) throw notFound(`Campeão não encontrado: ${slug}`);
    return c;
  };
  const me = resolve(q.champion);
  const allies = q.allies.map(resolve);
  const enemies = q.enemies.map(resolve);
  const ids = [me, ...allies, ...enemies].map((c) => c.id);
  if (new Set(ids).size !== ids.length)
    throw new HttpError(400, 'bad_request', 'Campeão repetido no draft');

  const utility = await loadUtility(db, catalog.version, ids);
  // Itens também pelo texto em inglês (o pt-BR diz "Ferimento", o es diz "heridas graves").
  const english = q.locale === 'en' ? catalog : await loadCatalog(db, 'en');
  const answersOf = new Map(
    english
      .list('item')
      .map((i) => [i.id, itemAnswers({ tags: i.tags, details: String(i.meta.details ?? '') })]),
  );
  const profile = (list: typeof enemies) =>
    damageProfile(
      list.map((c) => ({
        info: catalog.info(c.id),
        tags: c.tags,
        heal: utility.get(c.id)?.heal ?? false,
        cc: utility.get(c.id)?.cc ?? false,
      })),
    );
  const ref = (c: typeof me) => ({ id: c.id, slug: c.slug, name: c.name, image: c.image });

  const partition = pickPartition(await allPartitions(db), q);
  const enemyProfile = profile(enemies);
  const base = {
    partition: partition?.info ?? null,
    champion: ref(me),
    role: q.role,
    allies: allies.map(ref),
    enemies: enemies.map(ref),
    enemyProfile,
    allyProfile: profile([me, ...allies]),
  };
  const options = partition
    ? (await getBuildOptions(db, partition.key, q.role, me.id)).filter((o) => o.kind === 'item')
    : [];

  // Sem partidas coletadas: recomenda pelos atributos reais do Data Dragon.
  if (options.length === 0)
    return { ...base, ...attributeBuild(catalog, me, enemyProfile, answersOf) };

  const items = options
    .map((o) => {
      const itemId = Number(o.optionKey);
      const candidate = {
        itemId,
        tags: catalog.tags('item', itemId),
        ...answersOf.get(itemId),
        stats: toStat(o),
        pickRate: o.pickRate,
      };
      const { score, reasons } = scoreItem(candidate, enemyProfile);
      return {
        item: catalog.asset('item', itemId),
        stats: candidate.stats,
        pickRate: o.pickRate,
        score,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
  return { ...base, source: 'stats' as const, boots: null, items };
}

/** Cura e controle lidos sempre do texto em inglês: o resultado não muda com o idioma da página. */
async function loadUtility(db: Database, version: string | null, ids: number[]) {
  const map = new Map<number, { heal: boolean; cc: boolean }>();
  if (!version) return map;
  const rows = await getAbilityTexts(db, version, UTILITY_TEXT_LOCALE, ids);
  for (const row of rows) {
    map.set(row.championId, utilityFromText(row.abilities.map((a) => a.description).join('\n')));
  }
  return map;
}

function toCandidate(i: ReturnType<Catalog['list']>[number]): ItemCandidate {
  const m = i.meta;
  return {
    id: i.id,
    tags: i.tags,
    goldTotal: typeof m.goldTotal === 'number' ? m.goldTotal : null,
    into: Array.isArray(m.into) ? (m.into as number[]) : [],
    depth: typeof m.depth === 'number' ? m.depth : 1,
    purchasable: m.purchasable === true && m.inStore !== false && !m.requiredChampion,
    // O Data Dragon marca como "Summoner's Rift" variantes de outros modos com id de 6 dígitos
    // (32xxxx, 66xxxx: Demon King's Crown, The Collector duplicado...). Os itens da loja têm id < 10000.
    summonersRift: m.summonersRift === true && i.id < 10_000,
  };
}

/** Build por atributos: tags reais dos itens × arquétipo do campeão × time inimigo. */
function attributeBuild(
  catalog: Catalog,
  me: { id: number; tags: string[] },
  enemy: DamageProfile,
  answersOf: Map<number, { grievous: boolean; tenacity: boolean }>,
) {
  const archetype = archetypeOf(me.tags, catalog.info(me.id));
  const all = catalog.list('item');
  const candidates = all.map(toCandidate);
  const seen = new Set<string>();
  const items = candidates
    .filter(isFinalItem)
    .map((c) => ({ c, ...scoreByAttributes(c, archetype, enemy, answersOf.get(c.id)) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.c.goldTotal ?? 0) - (a.c.goldTotal ?? 0))
    .filter((x) => {
      // O Data Dragon repete itens com o mesmo nome (modos especiais).
      const name = catalog.asset('item', x.c.id).name;
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    })
    .slice(0, 6)
    .map((x) => ({
      item: catalog.asset('item', x.c.id),
      stats: null,
      pickRate: null,
      score: x.score,
      reasons: x.reasons,
    }));
  const boots = pickBoots(candidates, archetype, enemy);
  return {
    source: 'attributes' as const,
    boots: boots ? catalog.asset('item', boots.id) : null,
    items,
  };
}
