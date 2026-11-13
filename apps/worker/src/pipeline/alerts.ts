import { type Alert } from '@elofy/shared';

/** Lógica pura de alerta (issue #56): decide a partir de números, sem banco nem relógio global. */

export type AlertThresholds = {
  /** Sem partida nova há mais que isso (horas) a coleta é dada como parada. */
  stallHours: number;
  /** A fila só conta como "crescendo" acima deste tamanho. */
  queueMinSize: number;
  /** Quantas amostras seguidas (não decrescentes) formam uma tendência. */
  queueMinSamples: number;
  /** Janela (minutos) em que um 401/403 ainda mantém o alerta de chave. */
  authWindowMinutes: number;
  /** Agregação mais velha que (intervalo × fator) vira aviso. */
  aggregateStaleFactor: number;
};

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  stallHours: 3,
  queueMinSize: 200,
  queueMinSamples: 6,
  authWindowMinutes: 30,
  aggregateStaleFactor: 3,
};

export type AlertSnapshot = {
  now: Date;
  /** Quando o processo subiu: referência quando ainda não há nenhuma partida gravada. */
  startedAt: Date;
  /** Há chave e coleta agendada? Sem isso, "coleta parada" é esperado, não alerta. */
  collectionEnabled: boolean;
  lastMatchIngestedAt: Date | null;
  lastAggregatedAt: Date | null;
  aggregateEveryMinutes: number;
  /** Amostras do tamanho da fila de espera, da mais antiga para a mais nova. */
  queueWaitingHistory: number[];
  lastAuthFailureAt: Date | null;
  lastAuthFailureStatus: 401 | 403 | null;
};

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** Fila "cresce sem parar": nunca recua, termina maior que começou e passou do mínimo. */
export function isQueueGrowing(history: number[], minSize: number, minSamples: number): boolean {
  if (history.length < minSamples) return false;
  const recent = history.slice(-minSamples);
  const first = recent[0] ?? 0;
  const last = recent[recent.length - 1] ?? 0;
  if (last <= minSize || last <= first) return false;
  return recent.every((value, i) => i === 0 || value >= (recent[i - 1] ?? 0));
}

export function evaluateAlerts(
  snapshot: AlertSnapshot,
  thresholds: AlertThresholds = DEFAULT_ALERT_THRESHOLDS,
): Alert[] {
  const alerts: Alert[] = [];
  const nowMs = snapshot.now.getTime();

  if (snapshot.collectionEnabled) {
    const reference = snapshot.lastMatchIngestedAt ?? snapshot.startedAt;
    const hours = (nowMs - reference.getTime()) / HOUR_MS;
    if (hours >= thresholds.stallHours) {
      const since = snapshot.lastMatchIngestedAt
        ? `a última partida gravada tem ${hours.toFixed(1)} h`
        : `nenhuma partida gravada desde a subida do worker (${hours.toFixed(1)} h)`;
      alerts.push({
        code: 'collection_stalled',
        severity: 'critical',
        message: `Coleta parada: ${since} (limite ${thresholds.stallHours} h).`,
      });
    }
  }

  if (
    isQueueGrowing(
      snapshot.queueWaitingHistory,
      thresholds.queueMinSize,
      thresholds.queueMinSamples,
    )
  ) {
    const last = snapshot.queueWaitingHistory[snapshot.queueWaitingHistory.length - 1] ?? 0;
    alerts.push({
      code: 'queue_growing',
      severity: 'warning',
      message: `A fila só cresce e tem ${last} jobs esperando.`,
    });
  }

  if (snapshot.lastAuthFailureAt && snapshot.lastAuthFailureStatus) {
    const minutes = (nowMs - snapshot.lastAuthFailureAt.getTime()) / MINUTE_MS;
    if (minutes <= thresholds.authWindowMinutes) {
      alerts.push({
        code: 'riot_key_rejected',
        severity: 'critical',
        message: `A Riot respondeu HTTP ${snapshot.lastAuthFailureStatus}: chave expirada, revogada ou sem acesso.`,
      });
    }
  }

  if (snapshot.lastAggregatedAt) {
    const limitMs = snapshot.aggregateEveryMinutes * thresholds.aggregateStaleFactor * MINUTE_MS;
    const ageMs = nowMs - snapshot.lastAggregatedAt.getTime();
    if (ageMs > limitMs) {
      alerts.push({
        code: 'aggregation_stale',
        severity: 'warning',
        message: `Última agregação há ${Math.round(ageMs / MINUTE_MS)} min (esperado a cada ${snapshot.aggregateEveryMinutes} min).`,
      });
    }
  }

  return alerts;
}

/** Alertas que entraram ou saíram desde a última avaliação, para logar só a mudança. */
export function diffAlerts(
  previous: readonly Alert[],
  current: readonly Alert[],
): { raised: Alert[]; cleared: string[] } {
  const before = new Set(previous.map((a) => a.code));
  const after = new Set(current.map((a) => a.code));
  return {
    raised: current.filter((a) => !before.has(a.code)),
    cleared: [...before].filter((code) => !after.has(code)),
  };
}
