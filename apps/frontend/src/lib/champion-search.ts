import { normalizeName } from './text';

type Searchable = { slug: string; name: string };

/** Quantos resultados mostrar enquanto a pessoa digita. */
export const MAX_CHAMPION_RESULTS = 12;

/**
 * Busca de campeão por nome ou slug. Campo vazio = nenhuma sugestão
 * (a lista não abre inteira sozinha). Quem começa com o texto vem primeiro.
 */
export function searchChampions<T extends Searchable>(options: readonly T[], query: string): T[] {
  const q = normalizeName(query);
  if (!q) return [];
  const starts = options.filter((c) => normalizeName(c.name).startsWith(q));
  const contains = options.filter(
    (c) =>
      !starts.includes(c) &&
      (normalizeName(c.name).includes(q) || normalizeName(c.slug).includes(q)),
  );
  return [...starts, ...contains].slice(0, MAX_CHAMPION_RESULTS);
}
