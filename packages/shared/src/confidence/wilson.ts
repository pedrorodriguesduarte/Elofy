export type ConfidenceSeal = 'baixa' | 'media' | 'alta';

export type WilsonInterval = {
  lower: number;
  upper: number;
  width: number;
};

export type ConfidenceResult = {
  rate: number;
  sampleSize: number;
  interval: WilsonInterval;
  seal: ConfidenceSeal;
};

const Z_95 = 1.96;

/**
 * Intervalo de Wilson para proporção binomial (confiança 95%).
 * Retorna bounds em [0, 1].
 */
export function wilsonInterval(successes: number, sampleSize: number, z = Z_95): WilsonInterval {
  if (!Number.isFinite(successes) || !Number.isFinite(sampleSize) || sampleSize <= 0) {
    return { lower: 0, upper: 1, width: 1 };
  }

  const n = sampleSize;
  const p = Math.min(1, Math.max(0, successes / n));
  const z2 = z * z;
  const denominator = 1 + z2 / n;
  const center = p + z2 / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  const lower = Math.max(0, (center - margin) / denominator);
  const upper = Math.min(1, (center + margin) / denominator);

  return { lower, upper, width: upper - lower };
}

/**
 * Selo de confiança do Elofy (regra de produto, ajustável).
 * - baixa: n < 30 ou largura > 0.15
 * - média: n >= 30 e largura <= 0.15
 * - alta: n >= 200 e largura <= 0.06
 */
export function confidenceSeal(sampleSize: number, width: number): ConfidenceSeal {
  if (sampleSize < 30 || width > 0.15) {
    return 'baixa';
  }
  if (sampleSize >= 200 && width <= 0.06) {
    return 'alta';
  }
  return 'media';
}

export function computeConfidence(successes: number, sampleSize: number): ConfidenceResult {
  const interval = wilsonInterval(successes, sampleSize);
  const rate = sampleSize > 0 ? successes / sampleSize : 0;
  return {
    rate,
    sampleSize,
    interval,
    seal: confidenceSeal(sampleSize, interval.width),
  };
}
