import { createHash } from 'node:crypto';

/** PUUID é identificador pessoal: nos logs só aparece mascarado. */
export function maskPuuid(puuid: string): string {
  return puuid.length <= 8 ? '***' : `${puuid.slice(0, 6)}…${puuid.slice(-2)}`;
}

/**
 * Chave estável de um PUUID para ids de job (deduplicação), sem guardar o PUUID no id.
 * O id aparece em logs e no painel do BullMQ.
 */
export function puuidKey(puuid: string): string {
  return createHash('sha256').update(puuid).digest('hex').slice(0, 16);
}

/** Mascara trechos longos (PUUID, ids opacos) de um texto antes de ir ao log. */
export function maskIds(text: string | undefined | null): string | undefined {
  if (!text) return undefined;
  return text.replace(/[A-Za-z0-9_-]{40,}/g, (id) => maskPuuid(id));
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
