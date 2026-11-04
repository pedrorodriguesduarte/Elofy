import { describe, expect, it, vi } from 'vitest';
import { fetchMerakiPositions, toRiotRoles } from './meraki';

describe('Meraki', () => {
  it('converte SUPPORT para UTILITY e ignora valores desconhecidos', () => {
    expect(toRiotRoles(['MIDDLE', 'SUPPORT', 'XYZ'])).toEqual(['MIDDLE', 'UTILITY']);
  });

  it('lê o arquivo de campeões', async () => {
    const body = {
      Ahri: { id: 103, key: 'Ahri', positions: ['MIDDLE'] },
      Thresh: { id: 412, key: 'Thresh', positions: ['SUPPORT'] },
    };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body)));
    await expect(fetchMerakiPositions(fetchImpl as unknown as typeof fetch)).resolves.toEqual([
      { championId: 103, positions: ['MIDDLE'] },
      { championId: 412, positions: ['UTILITY'] },
    ]);
  });
});
