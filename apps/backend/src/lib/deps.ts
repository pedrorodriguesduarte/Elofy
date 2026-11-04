import { type Database } from '@elofy/db';
import { type RiotHttp } from '@elofy/riot-client';
import { type Cache } from './cache';
import { unavailable } from './errors';

/** Dependências externas da API, injetadas em buildApp (facilita testes). */
export type AppDeps = {
  db: Database | null;
  cache: Cache;
  /** Cliente HTTP da Riot (rate limit compartilhado); a API por região é criada sob demanda. */
  riotHttp: RiotHttp | null;
  pingRedis?: () => Promise<boolean>;
};

export function requireDb(deps: AppDeps): Database {
  if (!deps.db) throw unavailable('Banco de dados não configurado');
  return deps.db;
}
