/** Páginas públicas que entram no sitemap. Invocador e partida (dados de pessoa) ficam fora. */
export const PUBLIC_PATHS = [
  '',
  '/tier-list',
  '/champions',
  '/items',
  '/runes',
  '/draft',
  '/calendar',
  '/method',
  '/why',
  '/legal/privacy',
] as const;

export type SitemapEntry = {
  url: string;
  lastModified?: Date;
  alternates: { languages: Record<string, string> };
};

/** Uma entrada por página, na língua padrão, com as versões nos outros idiomas. */
export function buildSitemap(
  base: string,
  locales: readonly string[],
  defaultLocale: string,
  paths: readonly string[],
  lastModified?: Date,
): SitemapEntry[] {
  const root = base.replace(/\/+$/, '');
  return paths.map((path) => ({
    url: `${root}/${defaultLocale}${path}`,
    ...(lastModified ? { lastModified } : {}),
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [l, `${root}/${l}${path}`])),
    },
  }));
}
