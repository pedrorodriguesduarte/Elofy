import { cookies } from 'next/headers';
import { REGION_COOKIE, resolvePlatform } from './region';
import { type SearchParams } from './search-params';

type Params = Awaited<SearchParams>;

/** Parâmetros da página com `platform` preenchido pela URL, pelo cookie ou pelo BR1. */
export async function withRegion(sp: Params): Promise<Params & { platform: string }> {
  const jar = await cookies();
  return { ...sp, platform: resolvePlatform(sp.platform, jar.get(REGION_COOKIE)?.value) };
}
