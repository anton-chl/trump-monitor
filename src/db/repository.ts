import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./client.js";
import { alerts, classifications, posts } from "./schema.js";
import type { ClassificationResult, NormalizedPost } from "../types.js";

const BATCH_SIZE = 500;

function nowIso(): string {
  return new Date().toISOString();
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export async function getPostCount(): Promise<number> {
  const result = await db.select({ count: sql<number>`count(*)` }).from(posts);
  return Number(result[0]?.count ?? 0);
}

export async function getKnownPostIds(postIds: string[]): Promise<Set<string>> {
  if (postIds.length === 0) {
    return new Set();
  }

  const knownIds = new Set<string>();

  for (const batch of chunkArray(postIds, BATCH_SIZE)) {
    const rows = await db.select({ id: posts.id }).from(posts).where(inArray(posts.id, batch));
    for (const row of rows) {
      knownIds.add(row.id);
    }
  }

  return knownIds;
}

export async function insertPosts(records: NormalizedPost[]): Promise<void> {
  if (records.length === 0) {
    return;
  }

  const firstSeenAt = nowIso();

  for (const batch of chunkArray(records, BATCH_SIZE)) {
    await db
      .insert(posts)
      .values(
        batch.map((record) => ({
          id: record.id,
          createdAt: record.createdAt,
          contentRaw: record.contentRaw,
          contentClean: record.contentClean,
          url: record.url,
          mediaJson: JSON.stringify(record.media),
          repliesCount: record.repliesCount,
          reblogsCount: record.reblogsCount,
          favouritesCount: record.favouritesCount,
          firstSeenAt,
          source: record.source,
        })),
      )
      .onConflictDoNothing();
  }
}

export async function hasClassification(postId: string): Promise<boolean> {
  const row = await db.query.classifications.findFirst({
    where: eq(classifications.postId, postId),
  });

  return Boolean(row);
}

export async function insertClassification(postId: string, classification: ClassificationResult): Promise<void> {
  await db
    .insert(classifications)
    .values({
      id: crypto.randomUUID(),
      postId,
      useful: classification.useful,
      category: classification.category,
      urgency: classification.urgency,
      tickersJson: JSON.stringify(classification.tickers),
      companiesJson: JSON.stringify(classification.companies),
      sectorsJson: JSON.stringify(classification.sectors),
      assetsJson: JSON.stringify(classification.assets),
      marketMechanism: classification.marketMechanism,
      reason: classification.reason,
      confidence: classification.confidence,
      rawModelOutput: classification.rawModelOutput,
      createdAt: nowIso(),
    })
    .onConflictDoNothing();
}

export async function hasAlert(postId: string, channel: string): Promise<boolean> {
  const row = await db.query.alerts.findFirst({
    where: and(eq(alerts.postId, postId), eq(alerts.channel, channel)),
  });

  return Boolean(row);
}

export async function recordAlertAttempt(params: {
  postId: string;
  channel: string;
  status: "sent" | "failed";
  error?: string;
}): Promise<void> {
  await db
    .insert(alerts)
    .values({
      id: crypto.randomUUID(),
      postId: params.postId,
      channel: params.channel,
      status: params.status,
      error: params.error ?? null,
      sentAt: params.status === "sent" ? nowIso() : null,
      createdAt: nowIso(),
    })
    .onConflictDoUpdate({
      target: [alerts.postId, alerts.channel],
      set: {
        status: params.status,
        error: params.error ?? null,
        sentAt: params.status === "sent" ? nowIso() : null,
      },
    });
}

export async function getNewestStoredPost(): Promise<{ id: string; createdAt: string } | null> {
  const row = await db.query.posts.findFirst({
    columns: {
      id: true,
      createdAt: true,
    },
    orderBy: desc(posts.createdAt),
  });

  return row ?? null;
}
