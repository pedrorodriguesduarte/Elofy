/** PUUID é identificador pessoal: nos logs só aparece mascarado. */
export function maskPuuid(puuid: string): string {
  return puuid.length <= 8 ? '***' : `${puuid.slice(0, 6)}…${puuid.slice(-2)}`;
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
