/**
 * Sincronização manual de dados reais (sem Redis/fila):
 *   pnpm sync:static    Data Dragon: patches, campeões (habilidades, skins), itens, runas, feitiços
 *   pnpm sync:esports   calendário de campeonatos (Leaguepedia)
 * Lê DATABASE_URL do ambiente (ou do .env na raiz do repositório).
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createDb, migrateDatabase } from '@elofy/db';
import { createLeaguepediaSource } from '@elofy/esports';
import { createDdragonClient } from '@elofy/riot-client';
import pino from 'pino';
import { type JobContext } from '../jobs/context';
import { handlers } from '../jobs/handlers';

function loadDotEnv() {
  const file = path.resolve(process.cwd(), '../../.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!.replace(/^"|"$/g, '');
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  loadDotEnv();
  const what = process.argv[2];
  if (what !== 'static' && what !== 'esports') throw new Error('uso: sync.ts static|esports');
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definido (.env)');

  const logger = pino({
    level: 'info',
    transport: { target: 'pino-pretty', options: { colorize: true } },
  });
  await migrateDatabase(
    url,
    path.resolve(process.env.MIGRATIONS_DIR ?? '../../packages/db/drizzle'),
  );
  const db = createDb(url, { max: 8 });
  const ctx = {
    env: {} as JobContext['env'],
    db,
    riot: null,
    ddragon: createDdragonClient(),
    esports: createLeaguepediaSource({
      userAgent:
        process.env.ESPORTS_USER_AGENT ??
        'ElofyCalendarBot/1.0 (+https://github.com/pedrorodriguesduarte/Elofy)',
      pageDelayMs: 4_000,
    }),
    logger,
    enqueue: async () => {},
  } satisfies JobContext;

  try {
    if (what === 'static') {
      logger.info('Sincronizando Data Dragon (pode levar 1–2 min)…');
      logger.info(await handlers['sync-ddragon'](ctx, {}), 'Data Dragon sincronizado');
    } else {
      // A Leaguepedia limita consultas anônimas: tenta de novo esperando cada vez mais.
      for (let attempt = 1; ; attempt++) {
        try {
          logger.info(
            await handlers['sync-esports'](ctx, { daysBack: 30, daysAhead: 90 }),
            'Calendário sincronizado',
          );
          break;
        } catch (error) {
          const retryable =
            (error as { retryable?: boolean }).retryable !== false &&
            !String(error).includes('schema');
          if (!retryable || attempt >= 5) throw error;
          const wait = 30_000 * attempt;
          logger.warn(
            `Leaguepedia limitou as consultas; nova tentativa em ${wait / 1000}s (${attempt}/5)`,
          );
          await sleep(wait);
        }
      }
    }
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
