import { LEAGUE_APEX_TIERS, LEAGUE_TIERS_WITH_DIVISION, RIOT_PLATFORMS } from '@elofy/shared';
import { RiotApiError } from '@elofy/riot-client';
import { type Job, Queue, UnrecoverableError, Worker } from 'bullmq';
import { type Redis } from 'ioredis';
import { type JobContext } from './context';
import { INGEST_QUEUE_NAME, type JobName } from './definitions';
import { handlers } from './handlers';
import { maskIds } from '../lib/mask';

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
        if (error instanceof RiotApiError) ctx.metrics?.recordRiotStatus(error.status);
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
      {
        job: job?.name,
        // Ids antigos de player-matches ainda carregam o PUUID: mascarar sempre (issue #60).
        jobId: maskIds(job?.id),
        attempts: job?.attemptsMade,
        err: maskIds(error.message),
      },
      'job falhou',
    );
  });
  return worker;
}

/** Agendamentos recorrentes (idempotentes: upsert pelo id). */
const ALL_INGEST_TIERS = [...LEAGUE_TIERS_WITH_DIVISION, ...LEAGUE_APEX_TIERS];
const APEX = new Set<string>(LEAGUE_APEX_TIERS);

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
    'sync-pro-games',
    { every: 6 * 3600_000 },
    { name: 'sync-pro-games', data: {} },
  );
  await queue.upsertJobScheduler(
    'aggregate',
    { every: env.AGGREGATE_EVERY_MINUTES * 60_000 },
    { name: 'aggregate', data: {} },
  );
  // Um agendamento por região × elo. Ids antigos (só elo, ou com ":") são removidos.
  await queue.removeJobScheduler('seed-players');
  for (const tier of ALL_INGEST_TIERS) {
    const division = APEX.has(tier) ? 'I' : env.INGEST_DIVISION;
    await queue.removeJobScheduler(`seed-players:${tier}`);
    await queue.removeJobScheduler(`seed-players-${tier}-${division}`);
    for (const platform of RIOT_PLATFORMS) {
      const wanted =
        ctx.riot && env.INGEST_TIERS.includes(tier) && env.INGEST_PLATFORMS.includes(platform);
      const id = `seed-players-${platform}-${tier}-${division}`;
      if (wanted) {
        await queue.upsertJobScheduler(
          id,
          { every: env.INGEST_EVERY_MINUTES * 60_000 },
          {
            name: 'seed-players',
            data: {
              queue: env.INGEST_QUEUE,
              tier,
              division,
              playerCap: env.INGEST_PLAYER_CAP,
              platform,
            },
          },
        );
      } else {
        await queue.removeJobScheduler(id);
      }
    }
  }
}
