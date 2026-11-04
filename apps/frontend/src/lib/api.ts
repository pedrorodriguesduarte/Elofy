import { createElofyApiClient, ElofyApiError } from '@elofy/api-client';

/**
 * Cliente da API usado só no servidor (Server Components).
 * API_INTERNAL_URL: endereço dentro da rede Docker (ex.: http://api:4000).
 * Respostas ficam em cache do Next por 1 min (ISR): dados novos do worker aparecem rápido.
 */
export const api = createElofyApiClient({
  baseUrl:
    process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000',
  defaultInit: { next: { revalidate: 60 } },
});

export type Result<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/** Nunca deixa a página quebrar por falha da API: devolve um resultado tratável. */
export async function attempt<T>(promise: Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await promise };
  } catch (error) {
    if (error instanceof ElofyApiError)
      return { ok: false, status: error.status, message: error.message };
    return { ok: false, status: 0, message: error instanceof Error ? error.message : 'erro' };
  }
}
