import type { MetadataRoute } from 'next';

/** Páginas de pessoa (invocador e partida) e a API interna ficam fora dos buscadores. */
export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/*/summoner', '/*/matches/'],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
