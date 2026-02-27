import { index, integer, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const shortUrls = pgTable(
  'short_urls',
  {
    id: serial('id').primaryKey(),
    alias: varchar('alias', { length: 6 }).notNull().unique(),
    originalUrl: text('original_url').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (table) => [
    index('short_urls_alias_idx').on(table.alias),
    index('short_urls_created_at_idx').on(table.createdAt),
  ],
);

export const urlClicks = pgTable(
  'url_clicks',
  {
    id: serial('id').primaryKey(),
    shortUrlId: integer('short_url_id')
      .notNull()
      .references(() => shortUrls.id, { onDelete: 'cascade' }),
    clickedAt: timestamp('clicked_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (table) => [
    index('url_clicks_short_url_id_idx').on(table.shortUrlId),
    index('url_clicks_clicked_at_idx').on(table.clickedAt),
  ],
);
