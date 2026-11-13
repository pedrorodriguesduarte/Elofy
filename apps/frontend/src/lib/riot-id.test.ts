import { describe, expect, it } from 'vitest';
import { riotIdFromQuery } from './riot-id';

describe('riotIdFromQuery', () => {
  it('reconhece Nome#TAG e ignora o resto', () => {
    expect(riotIdFromQuery('  Faker#KR1 ')).toBe('Faker#KR1');
    expect(riotIdFromQuery('ahri')).toBeNull();
    expect(riotIdFromQuery('ab#BR1')).toBeNull();
    expect(riotIdFromQuery('Jogador#TAG#X')).toBeNull();
  });
});
