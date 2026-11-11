import { describe, expect, it } from 'vitest';
import { buildSitemap, PUBLIC_PATHS } from './sitemap';

describe('buildSitemap', () => {
  const entries = buildSitemap('https://elofy.example/', ['pt-BR', 'en', 'es'], 'pt-BR', [
    ...PUBLIC_PATHS,
    '/champions/Ahri',
  ]);

  it('uma URL por página, com as três línguas', () => {
    const tier = entries.find((e) => e.url.endsWith('/tier-list'));
    expect(tier).toEqual({
      url: 'https://elofy.example/pt-BR/tier-list',
      alternates: {
        languages: {
          'pt-BR': 'https://elofy.example/pt-BR/tier-list',
          en: 'https://elofy.example/en/tier-list',
          es: 'https://elofy.example/es/tier-list',
        },
      },
    });
    expect(entries[0]?.url).toBe('https://elofy.example/pt-BR');
  });

  it('não lista páginas de pessoa', () => {
    expect(entries.some((e) => /summoner|matches/.test(e.url))).toBe(false);
  });
});
