import { sqliteClient } from "./client.js";

export function migrateDatabase(): void {
  sqliteClient.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY NOT NULL,
      created_at TEXT NOT NULL,
      content_raw TEXT NOT NULL,
      content_clean TEXT NOT NULL,
      url TEXT NOT NULL,
      media_json TEXT NOT NULL,
      replies_count INTEGER NOT NULL,
      reblogs_count INTEGER NOT NULL,
      favourites_count INTEGER NOT NULL,
      first_seen_at TEXT NOT NULL,
      source TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts(created_at);
    CREATE INDEX IF NOT EXISTS posts_first_seen_at_idx ON posts(first_seen_at);

    CREATE TABLE IF NOT EXISTS classifications (
      id TEXT PRIMARY KEY NOT NULL,
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      useful INTEGER NOT NULL,
      category TEXT NOT NULL,
      urgency TEXT NOT NULL,
      tickers_json TEXT NOT NULL,
      companies_json TEXT NOT NULL,
      sectors_json TEXT NOT NULL,
      assets_json TEXT NOT NULL,
      market_mechanism TEXT NOT NULL,
      reason TEXT NOT NULL,
      confidence REAL NOT NULL,
      raw_model_output TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS classifications_post_id_idx ON classifications(post_id);
    CREATE UNIQUE INDEX IF NOT EXISTS classifications_post_unique ON classifications(post_id);

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY NOT NULL,
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      channel TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT,
      sent_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS alerts_post_id_idx ON alerts(post_id);
    CREATE UNIQUE INDEX IF NOT EXISTS alerts_post_channel_unique ON alerts(post_id, channel);

    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}
