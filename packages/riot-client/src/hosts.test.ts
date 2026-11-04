import { describe, expect, it } from 'vitest';
import { assertAllowedRiotHost, platformHost, regionalHost } from './hosts';

describe('riot hosts allowlist', () => {
  it('aceita BR1 e AMERICAS', () => {
    expect(platformHost('BR1')).toBe('br1.api.riotgames.com');
    expect(regionalHost('AMERICAS')).toBe('americas.api.riotgames.com');
  });

  it('rejeita host arbitrário', () => {
    expect(() => assertAllowedRiotHost('evil.example.com')).toThrow(/anti-SSRF/);
  });
});
