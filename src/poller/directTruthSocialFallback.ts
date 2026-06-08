import { appConfig } from "../config.js";
import type { ArchiveFetchResult, RawArchivePost } from "../types.js";

interface TruthSocialStatus {
  id: string;
  created_at: string;
  content?: string | null;
  url?: string | null;
  media_attachments?: Array<{ url?: string | null }>;
  replies_count?: number | null;
  reblogs_count?: number | null;
  favourites_count?: number | null;
}

export async function fetchDirectTruthSocialPosts(): Promise<ArchiveFetchResult> {
  const url = new URL(`https://truthsocial.com/api/v1/accounts/${appConfig.truthSocialAccountId}/statuses`);
  url.searchParams.set("exclude_replies", "true");
  url.searchParams.set("only_replies", "false");
  url.searchParams.set("with_muted", "true");
  url.searchParams.set("limit", "20");

  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "user-agent": "trump-truth-market-signal-monitor/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Truth Social direct fetch failed with status ${response.status}`);
  }

  const payload = (await response.json()) as TruthSocialStatus[];

  const posts: RawArchivePost[] = payload.map((item) => ({
    id: item.id,
    created_at: item.created_at,
    content: item.content ?? "",
    url: item.url ?? "",
    media: (item.media_attachments ?? []).flatMap((media) => (media.url ? [media.url] : [])),
    replies_count: Number(item.replies_count ?? 0),
    reblogs_count: Number(item.reblogs_count ?? 0),
    favourites_count: Number(item.favourites_count ?? 0),
  }));

  return {
    posts,
    fetchedAt: new Date().toISOString(),
    source: "truthsocial_direct",
  };
}
