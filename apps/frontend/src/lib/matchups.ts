import type { Matchup } from '@elofy/shared';

/** Separa melhores e piores matchups (só com amostra mínima). */
export function splitMatchups(matchups: Matchup[], minGames: number, limit = 6) {
  const eligible = matchups.filter((m) => m.stats.games >= minGames);
  const byWr = [...eligible].sort((a, b) => b.stats.winRate - a.stats.winRate);
  return {
    best: byWr.slice(0, limit),
    worst: [...byWr].reverse().slice(0, limit),
  };
}
