import { describe, expect, it } from 'vitest';
import { resolvePlatform } from './region';

describe('resolvePlatform', () => {
  it('a URL manda (link compartilhado abre na região do link)', () => {
    expect(resolvePlatform('KR', 'EUW1')).toBe('KR');
    expect(resolvePlatform(['NA1'], 'EUW1')).toBe('NA1');
  });
  it('sem URL, usa a região lembrada', () => {
    expect(resolvePlatform(undefined, 'EUW1')).toBe('EUW1');
  });
  it('sem nada (ou com lixo), BR1', () => {
    expect(resolvePlatform(undefined, undefined)).toBe('BR1');
    expect(resolvePlatform('XX9', '<script>')).toBe('BR1');
  });
});
