import { DEFAULT_LOCALE, LOCALES } from '@elofy/shared';
import type { MetadataRoute } from 'next';
import { api, attempt } from '@/lib/api';
import { buildSitemap, PUBLIC_PATHS } from '@/lib/sitemap';

/** Sitemap por idioma (issue #58). Campeões entram quando a API responde. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const roster = await attempt(api.getChampions(DEFAULT_LOCALE));
  const champions = roster.ok ? roster.data.champions.map((c) => `/champions/${c.slug}`) : [];
  return buildSitemap(base, LOCALES, DEFAULT_LOCALE, [...PUBLIC_PATHS, ...champions]);
}
