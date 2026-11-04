import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/schema/*.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy',
  },
  strict: true,
  verbose: true,
});
