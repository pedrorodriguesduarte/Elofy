/**
 * Coleta parada (issue #47): com chave configurada e partidas já coletadas, a última
 * partida não pode ficar mais velha que o limite. Sem partida nenhuma, o aviso é outro
 * ("aguardando a primeira coleta"), então não conta como parada.
 */
export function isIngestStale(
  lastMatchAt: Date | null,
  now: Date,
  staleMinutes: number,
  keyConfigured: boolean,
): boolean {
  if (!keyConfigured || !lastMatchAt) return false;
  return now.getTime() - lastMatchAt.getTime() > staleMinutes * 60_000;
}
