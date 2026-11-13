import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ALERT_THRESHOLDS,
  diffAlerts,
  evaluateAlerts,
  isQueueGrowing,
  type AlertSnapshot,
} from './alerts';

const now = new Date('2026-11-13T12:00:00Z');
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

const healthy: AlertSnapshot = {
  now,
  startedAt: hoursAgo(48),
  collectionEnabled: true,
  lastMatchIngestedAt: hoursAgo(0.5),
  lastAggregatedAt: hoursAgo(0.2),
  aggregateEveryMinutes: 30,
  queueWaitingHistory: [10, 12, 8, 9, 11, 10],
  lastAuthFailureAt: null,
  lastAuthFailureStatus: null,
};
const codes = (s: AlertSnapshot) => evaluateAlerts(s).map((a) => a.code);

describe('alertas do worker', () => {
  it('sistema saudável não alerta', () => {
    expect(codes(healthy)).toEqual([]);
  });

  it('coleta parada: sem partida nova há mais de N horas', () => {
    expect(codes({ ...healthy, lastMatchIngestedAt: hoursAgo(5) })).toEqual(['collection_stalled']);
    expect(codes({ ...healthy, lastMatchIngestedAt: hoursAgo(2.9) })).toEqual([]);
  });

  it('sem nenhuma partida, conta desde a subida do worker', () => {
    expect(codes({ ...healthy, lastMatchIngestedAt: null, startedAt: hoursAgo(1) })).toEqual([]);
    expect(codes({ ...healthy, lastMatchIngestedAt: null, startedAt: hoursAgo(4) })).toEqual([
      'collection_stalled',
    ]);
  });

  it('sem chave (coleta desligada) não é alerta', () => {
    expect(
      codes({ ...healthy, collectionEnabled: false, lastMatchIngestedAt: hoursAgo(100) }),
    ).toEqual([]);
  });

  it('fila que só cresce acima do mínimo alerta', () => {
    expect(codes({ ...healthy, queueWaitingHistory: [100, 150, 210, 260, 300, 400] })).toEqual([
      'queue_growing',
    ]);
  });

  it('fila grande mas estável, que recuou, pequena ou curta não alerta', () => {
    expect(isQueueGrowing([500, 500, 500, 500, 500, 500], 200, 6)).toBe(false);
    expect(isQueueGrowing([100, 300, 400, 350, 450, 500], 200, 6)).toBe(false);
    expect(isQueueGrowing([10, 20, 30, 40, 50, 60], 200, 6)).toBe(false);
    expect(isQueueGrowing([300, 400], 200, 6)).toBe(false);
  });

  it('401 ou 403 recente da Riot é crítico; antigo some', () => {
    const recent = {
      ...healthy,
      lastAuthFailureAt: new Date(now.getTime() - 5 * 60_000),
      lastAuthFailureStatus: 403 as const,
    };
    const result = evaluateAlerts(recent);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ code: 'riot_key_rejected', severity: 'critical' });
    expect(result[0]?.message).toContain('403');
    expect(codes({ ...recent, lastAuthFailureAt: hoursAgo(3) })).toEqual([]);
  });

  it('agregação atrasada vira aviso', () => {
    expect(codes({ ...healthy, lastAggregatedAt: hoursAgo(3) })).toEqual(['aggregation_stale']);
    expect(codes({ ...healthy, lastAggregatedAt: null })).toEqual([]);
  });

  it('limites podem ser ajustados', () => {
    const result = evaluateAlerts(
      { ...healthy, lastMatchIngestedAt: hoursAgo(2) },
      { ...DEFAULT_ALERT_THRESHOLDS, stallHours: 1 },
    );
    expect(result.map((a) => a.code)).toEqual(['collection_stalled']);
  });

  it('a mensagem nunca carrega PUUID nem chave', () => {
    const all = evaluateAlerts({
      ...healthy,
      lastMatchIngestedAt: hoursAgo(9),
      lastAuthFailureAt: now,
      lastAuthFailureStatus: 401,
      queueWaitingHistory: [100, 150, 210, 260, 300, 400],
      lastAggregatedAt: hoursAgo(9),
    });
    expect(all).toHaveLength(4);
    for (const a of all) expect(a.message).not.toMatch(/[A-Za-z0-9_-]{40,}|RGAPI/);
  });

  it('diffAlerts devolve só o que mudou', () => {
    const a = evaluateAlerts({ ...healthy, lastMatchIngestedAt: hoursAgo(9) });
    const b = evaluateAlerts({ ...healthy, lastAggregatedAt: hoursAgo(9) });
    const diff = diffAlerts(a, b);
    expect(diff.raised.map((x) => x.code)).toEqual(['aggregation_stale']);
    expect(diff.cleared).toEqual(['collection_stalled']);
    expect(diffAlerts(a, a)).toEqual({ raised: [], cleared: [] });
  });
});
