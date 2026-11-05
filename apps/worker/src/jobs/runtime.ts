import { LEAGUE_TIERS_WITH_DIVISION } from '@elofy/shared';
import { RiotApiError } from '@elofy/riot-client';
import { type Job, Queue, UnrecoverableError, Worker } from 'bullmq';
import { type Redis } from 'ioredis';
import { type JobContext } from './context';
import { INGEST_QUEUE_NAME, type JobName } from './definitions';
import { handlers } from './handlers';

export function createIngestQueue(connection: Redis) {
  return new Queue(INGEST_QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      attempts: 4,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: { age: 24 * 3600, count: 5_000 },
      removeOnFail: { age: 7 * 24 * 3600 },
    },
  });
}

export function createIngestWorker(connection: Redis, ctx: JobContext, concurrency: number) {
  const worker = new Worker(
    INGEST_QUEUE_NAME,
    async (job: Job) => {
      const handler = handlers[job.name as JobName] as
        ((c: JobContext, d: unknown) => Promise<unknown>) | undefined;
      if (!handler) throw new UnrecoverableError(`Job desconhecido: ${job.name}`);
      try {
        return await handler(ctx, job.data);
      } catch (error) {
        // Erros 4xx da Riot (chave inválida, requisição errada) não melhoram com retry.
        if (error instanceof RiotApiError && !error.retryable)
          throw new UnrecoverableError(error.message);
        throw error;
      }
    },
    { connection, concurrency },
  );

  worker.on('failed', (job, error) => {
    ctx.logger.warn(
      { job: job?.name, jobId: job?.id, attempts: job?.attemptsMade, err: error.message },
      'job falhou',
    );
  });
  return worker;
}

/** Agendamentos recorrentes (idempotentes: upsert pelo id). */
const ALL_INGEST_TIERS = LEAGUE_TIERS_WITH_DIVISION;

export async function scheduleRecurringJobs(queue: Queue, ctx: JobContext): Promise<void> {
  const { env } = ctx;
  await queue.upsertJobScheduler(
    'sync-ddragon',
    { every: 6 * 3600_000 },
    { name: 'sync-ddragon', data: {} },
  );
  // Leaguepedia limita consultas anônimas: sincroniza a cada 6 h.
  await queue.upsertJobScheduler(
    'sync-esports',
    { every: 6 * 3600_000 },
    { name: 'sync-esports', data: {} },
  );
  await queue.upsertJobScheduler(
    'aggregate',
    { every: env.AGGREGATE_EVERY_MINUTES * 60_000 },
    { name: 'aggregate', data: {} },
  );
  // Um agendamento por elo (INGEST_TIERS); o antigo agendamento único é removido.
  await queue.removeJobScheduler('seed-players');
  for (const tier of ALL_INGEST_TIERS) {
    const id = `seed-players:${tier}`;
    if (ctx.riot && env.INGEST_TIERS.includes(tier)) {
      await queue.upsertJobScheduler(
        id,
        { every: env.INGEST_EVERY_MINUTES * 60_000 },
        {
          name: 'seed-players',
          data: {
            queue: env.INGEST_QUEUE,
            tier,
            division: env.INGEST_DIVISION,
            playerCap: env.INGEST_PLAYER_CAP,
          },
        },
      );
    } else {
      await queue.removeJobScheduler(id);
    }
  }
}
