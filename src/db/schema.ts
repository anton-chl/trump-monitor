import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const posts = sqliteTable(
  "posts",
  {
    id: text("id").primaryKey(),
    createdAt: text("created_at").notNull(),
    contentRaw: text("content_raw").notNull(),
    contentClean: text("content_clean").notNull(),
    url: text("url").notNull(),
    mediaJson: text("media_json").notNull(),
    repliesCount: integer("replies_count").notNull(),
    reblogsCount: integer("reblogs_count").notNull(),
    favouritesCount: integer("favourites_count").notNull(),
    firstSeenAt: text("first_seen_at").notNull(),
    source: text("source").notNull(),
  },
  (table) => ({
    createdAtIdx: index("posts_created_at_idx").on(table.createdAt),
    firstSeenAtIdx: index("posts_first_seen_at_idx").on(table.firstSeenAt),
  }),
);

export const classifications = sqliteTable(
  "classifications",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    useful: integer("useful", { mode: "boolean" }).notNull(),
    category: text("category").notNull(),
    urgency: text("urgency").notNull(),
    tickersJson: text("tickers_json").notNull(),
    companiesJson: text("companies_json").notNull(),
    sectorsJson: text("sectors_json").notNull(),
    assetsJson: text("assets_json").notNull(),
    marketMechanism: text("market_mechanism").notNull(),
    reason: text("reason").notNull(),
    confidence: real("confidence").notNull(),
    rawModelOutput: text("raw_model_output").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    postIdIdx: index("classifications_post_id_idx").on(table.postId),
    postUnique: uniqueIndex("classifications_post_unique").on(table.postId),
  }),
);

export const alerts = sqliteTable(
  "alerts",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    channel: text("channel").notNull(),
    status: text("status").notNull(),
    error: text("error"),
    sentAt: text("sent_at"),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    postChannelUnique: uniqueIndex("alerts_post_channel_unique").on(table.postId, table.channel),
    postIdIdx: index("alerts_post_id_idx").on(table.postId),
  }),
);

export const appState = sqliteTable(
  "app_state",
  {
    key: text("key").notNull(),
    value: text("value").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.key] }),
  }),
);

export type InsertPost = typeof posts.$inferInsert;
export type SelectPost = typeof posts.$inferSelect;
export type InsertClassification = typeof classifications.$inferInsert;
export type SelectClassification = typeof classifications.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;
