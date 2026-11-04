import { describe, expect, it } from 'vitest';
import { buildCsp } from './csp';

describe('buildCsp', () => {
  it('produção: nonce, sem unsafe-eval, frame-ancestors none', () => {
    const csp = buildCsp('abc', false);
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain('upgrade-insecure-requests');
    expect(csp).toContain('https://ddragon.leagueoflegends.com');
  });

  it('dev libera eval e websocket do HMR', () => {
    const csp = buildCsp('abc', true);
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain('ws:');
  });
});
