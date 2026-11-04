import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index';

export function createDb(connectionString: string, opts: { max?: number } = {}) {
  const client = postgres(connectionString, {
    max: opts.max ?? 10,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  });
  const db = drizzle(client, { schema });
  return Object.assign(db, { close: () => client.end() });
}

export type Database = ReturnType<typeof createDb>;
