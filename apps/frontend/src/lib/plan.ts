import {
  type Gap,
  LOWER_IS_BETTER,
  type MatchSummary,
  type Metrics,
  type PerformanceMetric,
  PERFORMANCE_METRICS,
} from '@elofy/shared';

export type Goal = { metric: PerformanceMetric; target: number };
export type WeeklyPlan = { createdAt: string; role: string; goals: Goal[] };

/** Valor da métrica numa partida. */
export function matchMetric(m: MatchSummary, metric: PerformanceMetric): number {
  const min = m.durationSec / 60;
  switch (metric) {
    case 'csPerMin':
      return m.cs / min;
    case 'visionPerMin':
      return m.visionScore / min;
    case 'deaths':
      return m.deaths;
    case 'killParticipation':
      return m.killParticipation;
    case 'damagePerMin':
      return m.damageToChampions / min;
  }
}

export function meetsTarget(metric: PerformanceMetric, value: number, target: number): boolean {
  return LOWER_IS_BETTER.has(metric) ? value <= target : value >= target;
}

/** Quanto você está atrás da referência, relativo (0 = igual ou melhor). */
export function shortfall(metric: PerformanceMetric, you: number, ref: number): number {
  if (ref === 0) return 0;
  const diff = LOWER_IS_BETTER.has(metric) ? you - ref : ref - you;
  return Math.max(0, diff / Math.abs(ref));
}

/**
 * Diferencial "plano semanal": até 3 metas nas métricas com maior distância
 * para o elo acima (ou o seu, no topo). Meta = metade do caminho até a referência,
 * para ser alcançável em uma semana.
 */
export function createPlan(gap: Gap, now = new Date()): WeeklyPlan | null {
  const ref: Metrics | null = gap.next ?? gap.current;
  if (!ref) return null;
  const goals = PERFORMANCE_METRICS.map((metric) => ({
    metric,
    short: shortfall(metric, gap.you[metric], ref[metric]),
  }))
    .filter((g) => g.short > 0)
    .sort((a, b) => b.short - a.short)
    .slice(0, 3)
    .map(({ metric }) => {
      const you = gap.you[metric];
      const target = you + (ref[metric] - you) / 2;
      return { metric, target: Number(target.toFixed(metric === 'killParticipation' ? 3 : 2)) };
    });
  if (goals.length === 0) return null;
  return { createdAt: now.toISOString(), role: gap.role, goals };
}

/** Progresso: partidas ranqueadas Solo/Duo depois da criação do plano, na mesma função. */
export function evaluatePlan(plan: WeeklyPlan, matches: MatchSummary[]) {
  const since = Date.parse(plan.createdAt);
  const relevant = matches.filter(
    (m) =>
      !m.remake && m.queueId === 420 && m.role === plan.role && Date.parse(m.startedAt) >= since,
  );
  return {
    games: relevant.length,
    goals: plan.goals.map((g) => ({
      ...g,
      done: relevant.filter((m) => meetsTarget(g.metric, matchMetric(m, g.metric), g.target))
        .length,
    })),
  };
}
