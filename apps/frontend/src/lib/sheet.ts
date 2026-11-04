import type { ChampionResponse, Matchup } from '@elofy/shared';
import { splitMatchups } from './matchups';

/** Conteúdo da ficha de matchup (mesma lógica para a página e para o PNG). */
export function buildSheet(data: ChampionResponse, opponentSlug?: string) {
  const top = <T>(list: T[]) => list[0] ?? null;
  const vs: Matchup | null = opponentSlug
    ? (data.matchups.find((m) => m.opponent.slug.toLowerCase() === opponentSlug.toLowerCase()) ??
      null)
    : null;
  const { best, worst } = splitMatchups(data.matchups, 10, 3);
  return {
    champion: data.champion,
    role: data.role,
    partition: data.partition,
    summary: data.summary,
    keystone: top(data.builds.keystone),
    runePage: top(data.builds.runePage),
    spells: top(data.builds.spells),
    startItems: top(data.builds.startItems),
    coreBuild: top(data.builds.coreBuild),
    skillMax: top(data.builds.skillMax),
    vs,
    best,
    worst,
  };
}
