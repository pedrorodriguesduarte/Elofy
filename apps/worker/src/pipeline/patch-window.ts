/**
 * Janela de patches recentes (issue #50). O histórico de cada jogador traz partidas de
 * patches antigos; sem corte, o banco espalhava a amostra por dezenas de patches.
 */

/** Os `n` patches mais novos, na ordem do Data Dragon (mais novo primeiro), sem repetir. */
export function recentPatchWindow(patchesNewestFirst: readonly string[], n: number): string[] {
  const out: string[] = [];
  for (const p of patchesNewestFirst) {
    if (!out.includes(p)) out.push(p);
    if (out.length >= n) break;
  }
  return out;
}

/**
 * A partida entra se o patch está na janela. Janela vazia (Data Dragon ainda não sincronizado)
 * não corta nada: melhor guardar do que descartar sem saber qual é o patch atual.
 */
export function isInPatchWindow(patch: string, window: readonly string[]): boolean {
  return window.length === 0 || window.includes(patch);
}

/** Início da busca de partidas (match-v5 `startTime`, em segundos). */
export function ingestStartTime(now: Date, maxAgeDays: number): number {
  return Math.floor(now.getTime() / 1000) - maxAgeDays * 86_400;
}
