import { normalizeName } from './text';

type Pickable = { name: string; roles: readonly string[] };

/**
 * Campeões visíveis no seletor do draft.
 * - Com texto na busca, procura em todos.
 * - Com filtro de rota, mostra quem joga a rota e, no fim, quem ainda não tem rota conhecida
 *   (campeão novo que a fonte de rotas ainda não traz). A rota nunca é inventada. Ver issue #34.
 */
export function visibleChampions<T extends Pickable>(
  champions: readonly T[],
  query: string,
  roleFilter: string | null,
): T[] {
  const q = normalizeName(query);
  if (q) return champions.filter((c) => normalizeName(c.name).includes(q));
  if (!roleFilter) return [...champions];
  return [
    ...champions.filter((c) => c.roles.includes(roleFilter)),
    ...champions.filter((c) => c.roles.length === 0),
  ];
}
