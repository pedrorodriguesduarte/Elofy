import { type Database } from '@elofy/db';
import { type RiotHttpEvent } from '@elofy/riot-client';
import { type Alert, workerMetricsResponseSchema, type WorkerMetricsResponse } from '@elofy/shared';
import { type Queue } from 'bullmq';
import { type Logger } from 'pino';
import {
  DEFAULT_ALERT_THRESHOLDS,
  diffAlerts,
  evaluateAlerts,
  type AlertThresholds,
} from './pipeline/alerts';
import {
  lastAggregatedAt,
  lastMatchIngestedAt,
  matchesCollectedPerHour,
} from './repositories/metrics.repo';

const HISTORY_SIZE = 60;
const DAY_MS = 24 * 3_600_000;

/** Contadores em memória (zeram quando o processo reinicia). Nada pessoal entra aqui. */
export class MetricsRegistry {
  readonly startedAt: Date;
  private rateLimited = 0;
  private authFailures = 0;
  private lastAuth: { at: Date; status: 401 | 403 } | null = null;
  private waitingHistory: number[] = [];

  constructor(private readonly now: () => Date = () => new Date()) {
    this.startedAt = now();
  }

  /** Ligar ao `onEvent` do RiotHttp. */
  onRiotEvent = (event: RiotHttpEvent): void => {
    if (event.type === 'rate_limited') this.rateLimited += 1;
  };

  /** Chamar quando um job falha com RiotApiError. Só 401/403 contam (chave). */
  recordRiotStatus(status: number): void {
    if (status === 401 || status === 403) {
      this.authFailures += 1;
      this.lastAuth = { at: this.now(), status };
    }
  }

  /**
   * Disjuntor da chave: a Riot recusou a chave (401/403) há menos de `windowMs`.
   * Enquanto isso, chamar a Riot só gasta a cota (que a API divide) e toma outro 401.
   */
  keyRejectedWithin(windowMs: number): boolean {
    return this.lastAuth !== null && this.now().getTime() - this.lastAuth.at.getTime() < windowMs;
  }

  sampleQueue(waiting: number): void {
    this.waitingHistory.push(waiting);
    if (this.waitingHistory.length > HISTORY_SIZE) this.waitingHistory.shift();
  }

  get queueHistory(): number[] {
    return [...this.waitingHistory];
  }

  get riot() {
    return {
      rateLimited429: this.rateLimited,
      authFailures: this.authFailures,
      lastAuthFailureAt: this.lastAuth?.at ?? null,
      lastAuthFailureStatus: this.lastAuth?.status ?? null,
    };
  }
}

export type MonitorOptions = {
  db: Database;
  queue: Queue;
  registry: MetricsRegistry;
  logger: Logger;
  collectionEnabled: boolean;
  aggregateEveryMinutes: number;
  thresholds?: Partial<AlertThresholds>;
  now?: () => Date;
};

export type Monitor = {
  /** Fotografia atual, já validada pelo schema Zod. */
  collect: () => Promise<WorkerMetricsResponse>;
  start: (intervalMs?: number) => void;
  stop: () => void;
};

export function createMonitor(options: MonitorOptions): Monitor {
  const { db, queue, registry, logger } = options;
  const now = options.now ?? (() => new Date());
  const thresholds = { ...DEFAULT_ALERT_THRESHOLDS, ...options.thresholds };
  let timer: NodeJS.Timeout | null = null;
  let lastAlerts: Alert[] = [];

  async function collect(): Promise<WorkerMetricsResponse> {
    const at = now();
    const [counts, perHour, lastMatch, lastAgg] = await Promise.all([
      queue.getJobCounts('waiting', 'active', 'delayed', 'failed'),
      matchesCollectedPerHour(db, new Date(at.getTime() - DAY_MS)),
      lastMatchIngestedAt(db),
      lastAggregatedAt(db),
    ]);
    const riot = registry.riot;
    const alerts = evaluateAlerts(
      {
        now: at,
        startedAt: registry.startedAt,
        collectionEnabled: options.collectionEnabled,
        lastMatchIngestedAt: lastMatch,
        lastAggregatedAt: lastAgg,
        aggregateEveryMinutes: options.aggregateEveryMinutes,
        queueWaitingHistory: registry.queueHistory,
        lastAuthFailureAt: riot.lastAuthFailureAt,
        lastAuthFailureStatus: riot.lastAuthFailureStatus,
      },
      thresholds,
    );
    return workerMetricsResponseSchema.parse({
      service: 'elofy-worker',
      timestamp: at.toISOString(),
      uptimeSeconds: (at.getTime() - registry.startedAt.getTime()) / 1000,
      matchesCollected: {
        byPlatformHour: perHour.map((r) => ({
          platform: r.platform,
          hour: r.hour.toISOString(),
          count: r.count,
        })),
        lastIngestedAt: lastMatch?.toISOString() ?? null,
      },
      riot: {
        rateLimited429: riot.rateLimited429,
        authFailures: riot.authFailures,
        lastAuthFailureAt: riot.lastAuthFailureAt?.toISOString() ?? null,
        lastAuthFailureStatus: riot.lastAuthFailureStatus,
      },
      queue: {
        waiting: counts.waiting ?? 0,
        active: counts.active ?? 0,
        delayed: counts.delayed ?? 0,
        failed: counts.failed ?? 0,
      },
      aggregation: {
        lastAggregatedAt: lastAgg?.toISOString() ?? null,
        ageSeconds: lastAgg ? Math.max(0, (at.getTime() - lastAgg.getTime()) / 1000) : null,
      },
      alerts,
    });
  }

  async function tick(): Promise<void> {
    try {
      const counts = await queue.getJobCounts('waiting');
      registry.sampleQueue(counts.waiting ?? 0);
      const snapshot = await collect();
      const { raised, cleared } = diffAlerts(lastAlerts, snapshot.alerts);
      lastAlerts = snapshot.alerts;
      for (const alert of raised) {
        const level = alert.severity === 'critical' ? 'error' : 'warn';
        logger[level]({ alert: alert.code, severity: alert.severity }, alert.message);
      }
      for (const code of cleared) logger.info({ alert: code }, 'alerta resolvido');
    } catch (error) {
      // Falha ao medir não derruba o worker nem apaga dado: só registra o motivo real.
      logger.warn(
        { err: error instanceof Error ? error.message : 'erro' },
        'monitor: coleta de métricas falhou',
      );
    }
  }

  return {
    collect,
    start(intervalMs = 60_000) {
      if (timer) return;
      timer = setInterval(() => void tick(), intervalMs);
      timer.unref();
      void tick();
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
