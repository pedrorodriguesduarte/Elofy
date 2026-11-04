import { RIOT_ALLOWED_HOSTS } from '@elofy/shared';

const ALLOWED = new Set<string>(RIOT_ALLOWED_HOSTS);

export function assertAllowedRiotHost(hostname: string): void {
  if (!ALLOWED.has(hostname.toLowerCase())) {
    throw new Error(`Host Riot não permitido (anti-SSRF): ${hostname}`);
  }
}

export function platformHost(platform: string): string {
  const host = `${platform.toLowerCase()}.api.riotgames.com`;
  assertAllowedRiotHost(host);
  return host;
}

export function regionalHost(routing: string): string {
  const host = `${routing.toLowerCase()}.api.riotgames.com`;
  assertAllowedRiotHost(host);
  return host;
}

export function ddragonHost(): string {
  const host = 'ddragon.leagueoflegends.com';
  assertAllowedRiotHost(host);
  return host;
}
