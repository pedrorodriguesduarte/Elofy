import { RIOT_PLATFORMS, type RiotPlatform } from '@elofy/shared';

/** Cookie com a última região escolhida (sem conta; ver issue #48 e a política de privacidade). */
export const REGION_COOKIE = 'elofy-region';
export const DEFAULT_PLATFORM: RiotPlatform = 'BR1';

export function isPlatform(value: unknown): value is RiotPlatform {
  return typeof value === 'string' && (RIOT_PLATFORMS as readonly string[]).includes(value);
}

/** Precedência: região da URL (link compartilhado) > região lembrada > BR1. */
export function resolvePlatform(fromUrl: unknown, fromCookie: unknown): RiotPlatform {
  const url = Array.isArray(fromUrl) ? fromUrl[0] : fromUrl;
  if (isPlatform(url)) return url;
  if (isPlatform(fromCookie)) return fromCookie;
  return DEFAULT_PLATFORM;
}
