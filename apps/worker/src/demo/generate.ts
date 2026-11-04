import { ROLES } from '@elofy/shared';
import { type NormalizedMatch, type NormalizedParticipant } from '../pipeline/types';
import { archetypeFor, DEMO_CHAMPIONS } from './catalog';

/** PRNG determinístico (mulberry32): a demo sai igual em toda máquina. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rand = () => number;
const pick = <T>(r: Rand, list: T[]): T => list[Math.floor(r() * list.length)]!;

/** "Q>E>W" → sequência de 18 níveis (R em 6, 11 e 16). */
export function skillSequence(maxOrder: string): string {
  const [a, b, c] = maxOrder.split('>') as [string, string, string];
  const counts: Record<string, number> = { [a]: 1, [b]: 1, [c]: 1 };
  const out = [a, c, b];
  for (let level = 4; level <= 18; level++) {
    if (level === 6 || level === 11 || level === 16) {
      out.push('R');
      continue;
    }
    const next = [a, b, c].find((k) => (counts[k] ?? 0) < 5)!;
    counts[next] = (counts[next] ?? 0) + 1;
    out.push(next);
  }
  return out.join('');
}

const byRole = Object.fromEntries(
  ROLES.map((role) => [role, DEMO_CHAMPIONS.filter((c) => c[7].includes(role))]),
);

/** Força oculta de cada campeão (só para gerar resultados plausíveis). */
function strength(id: number, tierIndex: number): number {
  const r = rng(id * 7919)();
  return (r - 0.5) * 0.12 + ((id % 3) - 1) * 0.01 * tierIndex;
}

export function generateMatch(
  r: Rand,
  k: number,
  tier: string,
  tierIndex: number,
  patch: string,
  start: number,
): NormalizedMatch {
  const used = new Set<number>();
  const participants: NormalizedParticipant[] = [];
  let edge = 0;
  const lineup = [100, 200].flatMap((teamId) =>
    ROLES.map((role) => {
      const pool = byRole[role]!.filter((c) => !used.has(c[0]));
      // Popularidade desigual: os primeiros da lista aparecem mais.
      const c = pool[Math.floor(r() ** 1.6 * pool.length)]!;
      used.add(c[0]);
      edge += (teamId === 100 ? 1 : -1) * strength(c[0], tierIndex);
      return { teamId, role, c };
    }),
  );
  const blueWins = r() < 0.5 + edge;
  const durationSec = 1300 + Math.floor(r() * 900);
  const minutes = durationSec / 60;
  const isRemake = r() < 0.01;

  lineup.forEach(({ teamId, role, c }, i) => {
    const [id, , , tags] = c;
    const arch = archetypeFor(tags, role);
    const win = teamId === 100 ? blueWins : !blueWins;
    const page = pick(r, arch.pages);
    const core = pick(r, arch.core);
    const extra = [...arch.extra].sort(() => r() - 0.5).slice(0, Math.floor(minutes / 12));
    const items = [...core, ...extra].slice(0, 6);
    const skillMax = pick(r, arch.skillMax);
    const csRate = role === 'UTILITY' ? 1.2 : role === 'JUNGLE' ? 5.4 : 6.6 + tierIndex * 0.4;
    participants.push({
      participantId: i + 1,
      puuid: `demo-${k}-${i}`,
      teamId,
      championId: id,
      role: role as NormalizedParticipant['role'],
      win,
      kills: Math.floor(r() * (role === 'UTILITY' ? 4 : 11)),
      deaths: Math.floor(r() * 9) + (win ? 0 : 2),
      assists: Math.floor(r() * 14) + (role === 'UTILITY' ? 6 : 0),
      cs: Math.round(minutes * (csRate + (r() - 0.5) * 2)),
      visionScore: Math.round(minutes * (role === 'UTILITY' ? 2.2 : 0.7 + r() * 0.4)),
      goldEarned: Math.round(minutes * (380 + r() * 120)),
      damageToChampions: Math.round(minutes * (role === 'UTILITY' ? 350 : 650 + r() * 400)),
      items,
      trinket: role === 'UTILITY' ? 3364 : 3340,
      spells: [...pick(r, arch.spells)].sort((x, y) => x - y),
      primaryStyle: page.style,
      subStyle: page.sub,
      keystone: page.perks[0]!,
      perks: [...page.perks, ...page.subPerks],
      statPerks: [5005, 5008, 5011],
      skillOrder: skillSequence(skillMax),
      startItems: [...pick(r, arch.start)].sort((x, y) => x - y),
      buildOrder: items,
      gameName: null,
      tagLine: null,
    });
  });

  const bans = [...DEMO_CHAMPIONS]
    .filter((c) => !used.has(c[0]))
    .sort(() => r() - 0.5)
    .slice(0, 10)
    .map((c, i) => ({ teamId: i < 5 ? 100 : 200, pickTurn: i + 1, championId: c[0] }));

  return {
    matchId: `DEMO_${tier}_${k}`,
    platform: 'BR1',
    queueId: 420,
    gameVersion: `${patch}.1.1`,
    patch,
    tier,
    gameStartedAt: new Date(start - k * 7 * 60_000),
    durationSec,
    isRemake,
    hasTimeline: true,
    participants,
    bans,
  };
}
