import { describe, expect, it } from 'vitest';
import { computeConfidence, confidenceSeal, wilsonInterval } from './wilson';

describe('wilsonInterval', () => {
  it('retorna intervalo degenerado quando n = 0', () => {
    expect(wilsonInterval(0, 0)).toEqual({ lower: 0, upper: 1, width: 1 });
  });

  it('centraliza taxa 50% em amostra grande', () => {
    const interval = wilsonInterval(500, 1000);
    expect(interval.lower).toBeGreaterThan(0.46);
    expect(interval.upper).toBeLessThan(0.54);
    expect(interval.width).toBeLessThan(0.07);
  });
});

describe('confidenceSeal', () => {
  it('marca baixa para amostra pequena', () => {
    expect(confidenceSeal(10, 0.05)).toBe('baixa');
  });

  it('marca alta para amostra grande e intervalo estreito', () => {
    expect(confidenceSeal(250, 0.05)).toBe('alta');
  });

  it('marca média no meio', () => {
    expect(confidenceSeal(80, 0.1)).toBe('media');
  });
});

describe('computeConfidence', () => {
  it('agrega taxa, intervalo e selo', () => {
    const result = computeConfidence(120, 200);
    expect(result.rate).toBe(0.6);
    expect(result.sampleSize).toBe(200);
    expect(result.interval.width).toBeLessThan(0.15);
    expect(result.seal).toBe('media');
  });

  it('n = 100 ainda tem intervalo largo demais (> 0,15) e fica baixa', () => {
    const result = computeConfidence(60, 100);
    expect(result.interval.width).toBeGreaterThan(0.15);
    expect(result.seal).toBe('baixa');
  });

  it('chega em alta com amostra grande', () => {
    expect(computeConfidence(1300, 2500).seal).toBe('alta');
  });
});
