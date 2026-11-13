/** Riot ID digitado na busca (Nome#TAG), no mesmo formato aceito pela página do invocador. */
export function riotIdFromQuery(query: string): string | null {
  const v = query.trim();
  return /^[^#]{3,16}#[^#\s]{2,5}$/u.test(v) ? v : null;
}
