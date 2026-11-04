import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/** Registro de saúde operacional / última agregação (preenchido a partir da Fase 1). */
export const dataFreshness = pgTable('data_freshness', {
  key: text('key').primaryKey(),
  label: text('label').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
