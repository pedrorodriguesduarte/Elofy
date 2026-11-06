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
  // Dependências CommonJS embutidas (ex.: undici, via @elofy/riot-client) chamam require()
  // de módulos do Node. Sem isto, o bundle ESM quebra ao iniciar: "Dynamic require of
  // \"assert\" is not supported".
  banner: {
    js: "import { createRequire as __elofyCreateRequire } from 'node:module'; const require = __elofyCreateRequire(import.meta.url);",
  },
});
