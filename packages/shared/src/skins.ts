/**
 * O Data Dragon lista os cromas junto com as skins, com o nome da skin base
 * seguido da cor entre parênteses ("Ahri Estrela do Pop (Ametista)").
 * Cromas não têm splash art própria: ficam de fora.
 */
export function withoutChromas<T extends { name: string; parentSkin?: number | null }>(
  skins: T[],
): T[] {
  const names = new Set(skins.map((s) => s.name));
  return skins.filter((s) => {
    if (s.parentSkin !== undefined && s.parentSkin !== null) return false;
    const m = /^(.*\S)\s*\([^()]+\)$/.exec(s.name);
    return !(m && names.has(m[1]!));
  });
}
