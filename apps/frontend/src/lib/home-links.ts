/** Filtros que a home guarda na URL. Qualquer outro parâmetro é descartado. */
const HOME_KEYS = ['platform', 'tier', 'role', 'patch'] as const;
type HomeKey = (typeof HOME_KEYS)[number];

export type HomeFilters = Partial<Record<HomeKey, string | undefined>>;

/**
 * Link da home ao trocar um filtro (elo, função ou patch): mantém a região e os outros
 * filtros já escolhidos. `change` com valor vazio ou `undefined` limpa aquele filtro.
 */
export function homeFilterHref(
  current: HomeFilters,
  change: HomeFilters,
): { pathname: '/'; query: Record<string, string> } {
  const merged: HomeFilters = { ...current, ...change };
  const query: Record<string, string> = {};
  for (const key of HOME_KEYS) {
    const value = merged[key];
    if (value) query[key] = value;
  }
  return { pathname: '/', query };
}
