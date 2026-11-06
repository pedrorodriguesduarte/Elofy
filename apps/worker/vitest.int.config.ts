import { defineConfig } from 'vitest/config';

// Testes de integração: só rodam com este arquivo (pnpm test:int). O padrão da URL fica aqui,
// em JavaScript, para funcionar no Windows (a sintaxe 'VAR=${VAR:-x} cmd' do script não funcionava).
const DEFAULT_TEST_DATABASE_URL =
  'postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy_test';
const url = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL;

// Esses testes executam "drop schema public cascade": nunca aponte para um banco que não seja de teste.
const database = new URL(url).pathname.slice(1);
if (!database.endsWith('_test')) {
  throw new Error(
    `TEST_DATABASE_URL aponta para "${database}". Os testes de integração apagam o schema public; use um banco cujo nome termine em "_test".`,
  );
}
process.env.TEST_DATABASE_URL = url;
// Limitador da Riot no Redis: banco 15 do Redis local, separado do usado pelo pnpm dev.
process.env.TEST_REDIS_URL ||= 'redis://localhost:6379/15';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/integration/**/*.test.ts'],
  },
});
