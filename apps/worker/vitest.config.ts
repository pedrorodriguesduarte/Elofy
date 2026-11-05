import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Integração só por `pnpm test:int` (vitest.int.config.ts), que recusa banco sem sufixo _test.
    // Aqui ela rodaria sem essa trava se TEST_DATABASE_URL estivesse no ambiente.
    exclude: ['src/integration/**'],
  },
});
