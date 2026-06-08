import { appConfig } from "../config.js";
import type { ArchiveFetchResult, RawArchivePost } from "../types.js";

function assertArchivePayload(payload: unknown): RawArchivePost[] {
  if (!Array.isArray(payload)) {
    throw new Error("CNN archive payload is not an array");
  }

  return payload
    .filter((item): item is RawArchivePost => typeof item === "object" && item !== null && typeof (item as RawArchivePost).id === "string")
    .map((item) => ({
      id: item.id,
      created_at: item.created_at,
      content: item.content ?? "",
      url: item.url ?? "",
      media: Array.isArray(item.media) ? item.media.filter((entry): entry is string => typeof entry === "string") : [],
      replies_count: Number(item.replies_count ?? 0),
      reblogs_count: Number(item.reblogs_count ?? 0),
      favourites_count: Number(item.favourites_count ?? 0),
    }));
}

export async function fetchArchive(): Promise<ArchiveFetchResult> {
  const response = await fetch(appConfig.archiveUrl, {
    headers: {
      accept: "application/json",
      "user-agent": "trump-truth-market-signal-monitor/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`CNN archive fetch failed with status ${response.status}`);
  }

  const payload = await response.json();
  const posts = assertArchivePayload(payload);

  return {
    posts,
    fetchedAt: new Date().toISOString(),
    source: "cnn_archive",
  };
}
