import { Agent, fetch as undiciFetch } from 'undici';

/** Resolvedores DNS-over-HTTPS (JSON) usados quando o DNS local devolve um servidor inacessível. */
const DOH_ENDPOINTS = ['https://cloudflare-dns.com/dns-query', 'https://dns.google/resolve'];

type DohAnswer = { type: number; data: string };

/** Endereços IPv4 de um host via DNS-over-HTTPS (tenta Cloudflare e depois Google). */
export async function resolveViaDoh(
  host: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string[]> {
  for (const endpoint of DOH_ENDPOINTS) {
    try {
      const url = `${endpoint}?name=${encodeURIComponent(host)}&type=A`;
      const res = await fetchImpl(url, {
        headers: { accept: 'application/dns-json' },
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) continue;
      const body = (await res.json()) as { Answer?: DohAnswer[] };
      const ips = (body.Answer ?? [])
        .filter((a) => a.type === 1 && /^\d{1,3}(\.\d{1,3}){3}$/.test(a.data))
        .map((a) => a.data);
      if (ips.length) return ips;
    } catch {
      // tenta o próximo resolvedor
    }
  }
  return [];
}

/** Erros de conexão em que vale tentar outro servidor do mesmo domínio. */
export function isConnectError(error: unknown): boolean {
  const code =
    (error as { cause?: { code?: string } }).cause?.code ?? (error as { code?: string }).code ?? '';
  return (
    /CONNECT_TIMEOUT|ETIMEDOUT|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH|ENOTFOUND|EAI_AGAIN/.test(
      code,
    ) ||
    (error instanceof Error && error.name === 'TimeoutError')
  );
}

/** Agent que conecta num IP fixo mantendo o nome do host (SNI e certificado continuam validados). */
function pinnedAgent(ip: string): Agent {
  return new Agent({
    connect: {
      lookup: (_host: string, options: { all?: boolean }, cb: (...args: unknown[]) => void) =>
        options?.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4),
    } as never,
  });
}

/**
 * fetch que, se a conexão normal falhar (DNS local apontando para um servidor
 * bloqueado), resolve o host por DNS-over-HTTPS e tenta os outros servidores.
 * Só deve ser usado para hosts fixos e confiáveis (ex.: Data Dragon).
 */
export function createResilientFetch(
  opts: { timeoutMs?: number; log?: (msg: string) => void } = {},
) {
  const timeoutMs = opts.timeoutMs ?? 10_000;
  const pinned = new Map<string, Agent>();

  return async function resilientFetch(url: string): Promise<Response> {
    const host = new URL(url).hostname;
    const agent = pinned.get(host);
    if (agent)
      return undiciFetch(url, {
        dispatcher: agent,
        signal: AbortSignal.timeout(timeoutMs),
      }) as unknown as Response;
    try {
      return await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    } catch (error) {
      if (!isConnectError(error)) throw error;
      const ips = await resolveViaDoh(host);
      for (const ip of ips) {
        const candidate = pinnedAgent(ip);
        try {
          const res = (await undiciFetch(url, {
            dispatcher: candidate,
            signal: AbortSignal.timeout(timeoutMs),
          })) as unknown as Response;
          pinned.set(host, candidate);
          opts.log?.(`${host}: DNS local inacessível; usando ${ip} (via DNS-over-HTTPS)`);
          return res;
        } catch (inner) {
          if (!isConnectError(inner)) throw inner;
        }
      }
      throw error;
    }
  };
}
