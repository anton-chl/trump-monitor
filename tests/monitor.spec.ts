import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { RawArchivePost } from "../src/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function cleanupDatabaseFiles(basePath: string): void {
  for (const suffix of ["", "-wal", "-shm"]) {
    const filePath = `${basePath}${suffix}`;
    if (existsSync(filePath)) {
      rmSync(filePath, { force: true });
    }
  }
}

describe("deduplication and first-run seeding behavior", () => {
  it("seeds existing posts on first run without classifying or alerting, then deduplicates later cycles", async () => {
    const dbPath = path.join(__dirname, "..", "data", `test-${Date.now()}.db`);
    cleanupDatabaseFiles(dbPath);

    process.env.DATABASE_URL = `file:${dbPath}`;
    process.env.GEMINI_API_KEY = "test-key";
    process.env.BACKFILL_MODE = "false";
    process.env.DISCORD_WEBHOOK_URL = "";
    process.env.RESEND_API_KEY = "";
    process.env.EMAIL_FROM = "";
    process.env.EMAIL_TO = "";

    const archivePosts: RawArchivePost[] = [
      {
        id: "1",
        created_at: "2026-05-16T10:00:00.000Z",
        content: "Tariffs on steel imports.",
        url: "https://truthsocial.com/@realDonaldTrump/posts/1",
        media: [],
        replies_count: 1,
        reblogs_count: 2,
        favourites_count: 3,
      },
    ];

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => archivePosts,
    }));

    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();

    const { migrateDatabase } = await import("../src/db/migrate.js");
    const { runMonitorCycle } = await import("../src/monitor.js");
    const { db, sqliteClient } = await import("../src/db/client.js");
    const schema = await import("../src/db/schema.js");

    migrateDatabase();

    const firstRun = await runMonitorCycle({ backfillMode: false });
    expect(firstRun.seeded).toBe(true);
    expect(firstRun.classified).toBe(0);

    const storedPosts = await db.select().from(schema.posts);
    const storedClassifications = await db.select().from(schema.classifications);
    expect(storedPosts).toHaveLength(1);
    expect(storedClassifications).toHaveLength(0);

    const secondRun = await runMonitorCycle({ backfillMode: false });
    expect(secondRun.seeded).toBe(false);
    expect(secondRun.newPosts).toBe(0);

    sqliteClient.close();
    cleanupDatabaseFiles(dbPath);
  });

  it("sends every new post to Discord and only reserves @everyone for useful ones", async () => {
    const dbPath = path.join(__dirname, "..", "data", `test-${Date.now()}-discord.db`);
    cleanupDatabaseFiles(dbPath);

    process.env.DATABASE_URL = `file:${dbPath}`;
    process.env.GEMINI_API_KEY = "test-key";
    process.env.BACKFILL_MODE = "false";
    process.env.DISCORD_WEBHOOK_URL = "https://discord.example/webhook";
    process.env.RESEND_API_KEY = "";
    process.env.EMAIL_FROM = "";
    process.env.EMAIL_TO = "";

    const firstArchive: RawArchivePost[] = [
      {
        id: "1",
        created_at: "2026-05-16T10:00:00.000Z",
        content: "Tariffs on steel imports.",
        url: "https://truthsocial.com/@realDonaldTrump/posts/1",
        media: [],
        replies_count: 1,
        reblogs_count: 2,
        favourites_count: 3,
      },
    ];

    const secondArchive: RawArchivePost[] = [
      ...firstArchive,
      {
        id: "2",
        created_at: "2026-05-16T10:01:00.000Z",
        content: "Great rally tonight.",
        url: "https://truthsocial.com/@realDonaldTrump/posts/2",
        media: [],
        replies_count: 4,
        reblogs_count: 5,
        favourites_count: 6,
      },
    ];

    let archiveFetchCount = 0;
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);

      if (init?.method === "POST" && url === "https://discord.example/webhook") {
        return {
          ok: true,
          text: async () => "",
        };
      }

      archiveFetchCount += 1;
      return {
        ok: true,
        json: async () => (archiveFetchCount === 1 ? firstArchive : secondArchive),
      };
    });

    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();

    const { migrateDatabase } = await import("../src/db/migrate.js");
    const { runMonitorCycle } = await import("../src/monitor.js");
    const { db, sqliteClient } = await import("../src/db/client.js");
    const schema = await import("../src/db/schema.js");

    migrateDatabase();

    const firstRun = await runMonitorCycle({ backfillMode: false });
    expect(firstRun.seeded).toBe(true);

    const secondRun = await runMonitorCycle({ backfillMode: false });
    expect(secondRun.seeded).toBe(false);
    expect(secondRun.newPosts).toBe(1);
    expect(secondRun.alertsSent).toBe(1);

    const discordCalls = fetchMock.mock.calls.filter(
      ([input, init]) => String(input) === "https://discord.example/webhook" && init?.method === "POST",
    );
    expect(discordCalls).toHaveLength(1);

    const discordPayload = JSON.parse(String(discordCalls[0]?.[1]?.body));
    expect(discordPayload).not.toHaveProperty("content");
    expect(discordPayload.embeds[0]?.fields).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "Category", value: "irrelevant" })]),
    );

    const storedAlerts = await db.select().from(schema.alerts);
    expect(storedAlerts).toHaveLength(1);
    expect(storedAlerts[0]?.channel).toBe("discord");
    expect(storedAlerts[0]?.status).toBe("sent");

    sqliteClient.close();
    cleanupDatabaseFiles(dbPath);
  });
});
