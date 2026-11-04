import { describe, expect, it } from 'vitest';
import { riotIdSchema } from './summoner';

describe('riotIdSchema', () => {
  it('separa nome e tag', () => {
    expect(riotIdSchema.parse(' Faker#KR1 ')).toEqual({ gameName: 'Faker', tagLine: 'KR1' });
    expect(riotIdSchema.parse('Pão de Queijo#BR1')).toEqual({
      gameName: 'Pão de Queijo',
      tagLine: 'BR1',
    });
  });

  it('rejeita formatos inválidos', () => {
    for (const bad of [
      'Faker',
      'a#BR1',
      'Faker#',
      'Faker#TOOLONG',
      'a#b#c',
      'x'.repeat(17) + '#BR1',
      'Fa\u0000ker#BR1',
    ]) {
      expect(riotIdSchema.safeParse(bad).success, bad).toBe(false);
    }
  });
});
