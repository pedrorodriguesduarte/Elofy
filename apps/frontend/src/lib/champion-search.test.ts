import { describe, expect, it } from 'vitest';
import { searchChampions } from './champion-search';

const roster = [
  { slug: 'Ahri', name: 'Ahri' },
  { slug: 'Akali', name: 'Akali' },
  { slug: 'MasterYi', name: 'Master Yi' },
  { slug: 'Kaisa', name: "Kai'Sa" },
  { slug: 'Shaco', name: 'Shaco' },
];

describe('searchChampions', () => {
  it('campo vazio não abre a lista', () => {
    expect(searchChampions(roster, '')).toEqual([]);
    expect(searchChampions(roster, '   ')).toEqual([]);
  });

  it('quem começa com o texto vem primeiro; acento e apóstrofo não atrapalham', () => {
    expect(searchChampions(roster, 'a').map((c) => c.name)).toEqual([
      'Ahri',
      'Akali',
      'Master Yi',
      "Kai'Sa",
      'Shaco',
    ]);
    expect(searchChampions(roster, 'kais').map((c) => c.slug)).toEqual(['Kaisa']);
    expect(searchChampions(roster, 'master').map((c) => c.slug)).toEqual(['MasterYi']);
  });
});
