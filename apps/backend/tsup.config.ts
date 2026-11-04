import { defineConfig } from 'tsup';

// Pacotes @elofy/* são consumidos como código-fonte TS; o bundle do app os embute.
export default defineConfig({
  entry: ['src/main.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  noExternal: [/^@elofy\//],
});
