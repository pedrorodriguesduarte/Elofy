import { describe, expect, it } from 'vitest';
import { comparePatchDesc, patchFromGameVersion } from './patch';

describe('patchFromGameVersion', () => {
  it('usa os dois primeiros segmentos', () => {
    expect(patchFromGameVersion('16.21.1.123')).toBe('16.21');
  });

  it('retorna null para valor inválido', () => {
    expect(patchFromGameVersion('invalid')).toBeNull();
  });
});

describe('comparePatchDesc', () => {
  it('ordena numericamente', () => {
    expect(['16.9', '16.10', '15.24'].sort(comparePatchDesc)).toEqual(['16.10', '16.9', '15.24']);
  });
});
