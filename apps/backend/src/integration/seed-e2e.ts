/**
 * Banco para os testes E2E (Playwright): apaga o schema, aplica as migrations e grava
 * os mesmos dados previsíveis da integração. Recusa banco cujo nome não termine em "_test".
 * Uso: TEST_DATABASE_URL=... pnpm --filter @elofy/backend e2e:seed
 */
import { fileURLToPath } from 'node:url';
import { createDb, migrateDatabase } from '@elofy/db';
import { sql } from 'drizzle-orm';
import { seedApiFixtures, seedBenchmarkMatches, seedEsports, seedStaticCatalog } from './seed';

async function main() {
  const url =
    process.env.TEST_DATABASE_URL ||
    'postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy_test';
  const database = new URL(url).pathname.slice(1);
  if (!database.endsWith('_test'))
    throw new Error(
      `TEST_DATABASE_URL aponta para "${database}". Use um banco terminado em _test.`,
    );

  const admin = createDb(url, { max: 1 });
  await admin.execute(sql`drop schema if exists public cascade`);
  await admin.execute(sql`drop schema if exists drizzle cascade`);
  await admin.execute(sql`create schema public`);
  await admin.close();
  await migrateDatabase(
    url,
    fileURLToPath(new URL('../../../../packages/db/drizzle', import.meta.url)),
  );

  const db = createDb(url);
  await seedApiFixtures(db);
  await seedBenchmarkMatches(db);
  await seedEsports(db);
  await seedStaticCatalog(db);
  await db.close();
  console.log(`banco ${database} pronto para o E2E`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
