import { type Database } from '@elofy/db';
import { type AppLocale, type DraftResponse, type draftQuerySchema } from '@elofy/shared';
import { type z } from 'zod';
import { HttpError, notFound } from '../../lib/errors';
import { toStat } from '../champions/builds';
import { loadCatalog } from '../stats/catalog';
import { allPartitions, pickPartition } from '../stats/partition';
import { getBuildOptions } from '../stats/repository';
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

  const profile = (list: typeof enemies) =>
    damageProfile(list.map((c) => ({ info: catalog.info(c.id), tags: c.tags })));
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
  if (!partition) return { ...base, items: [] };

  const options = (await getBuildOptions(db, partition.key, q.role, me.id)).filter(
    (o) => o.kind === 'item',
  );
  const items = options
    .map((o) => {
      const itemId = Number(o.optionKey);
      const candidate = {
        itemId,
        tags: catalog.tags('item', itemId),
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
  return { ...base, items };
}
