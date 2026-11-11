import { describe, expect, it } from 'vitest';
import { chunk, maskIds, maskPuuid, puuidKey } from './mask';

describe('maskPuuid', () => {
  it('não expõe o PUUID completo', () => {
    const puuid = 'abcdefghijklmnopqrstuvwxyz0123456789';
    expect(maskPuuid(puuid)).toBe('abcdef…89');
    expect(maskPuuid('short')).toBe('***');
  });
});

describe('chunk', () => {
  it('divide em blocos', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});

// PUUID sintético no formato da Riot (78 caracteres base64url), gerado para o teste.
const PUUID = 'Aa0_'.repeat(19) + 'Zz';

describe('puuidKey', () => {
  it('é estável, curta e não contém o PUUID', () => {
    expect(PUUID).toHaveLength(78);
    expect(puuidKey(PUUID)).toBe(puuidKey(PUUID));
    expect(puuidKey(PUUID)).toMatch(/^[0-9a-f]{16}$/);
    expect(puuidKey(`${PUUID}x`)).not.toBe(puuidKey(PUUID));
  });
});

describe('maskIds', () => {
  it('mascara o PUUID dentro de um jobId antigo e de uma mensagem de erro', () => {
    const masked = maskIds(`pm-${PUUID}-2026-11-06T17`)!;
    expect(masked.startsWith('pm-')).toBe(true);
    expect(masked).not.toContain(PUUID.slice(6, 30));
    expect(masked.length).toBeLessThan(20);
    expect(maskIds('HTTP 401 em match-v5.idsByPuuid')).toBe('HTTP 401 em match-v5.idsByPuuid');
    expect(maskIds(undefined)).toBeUndefined();
  });
});
