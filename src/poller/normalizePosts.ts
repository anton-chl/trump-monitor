import { cleanHtml } from "../utils/cleanHtml.js";
import type { NormalizedPost, RawArchivePost, SourceType } from "../types.js";

export function normalizePosts(posts: RawArchivePost[], source: SourceType): NormalizedPost[] {
  return posts
    .filter((post) => post.id && post.created_at && !Number.isNaN(Date.parse(post.created_at)))
    .map((post) => ({
      id: post.id,
      createdAt: new Date(post.created_at).toISOString(),
      contentRaw: post.content ?? "",
      contentClean: cleanHtml(post.content ?? ""),
      url: post.url ?? "",
      media: Array.isArray(post.media) ? post.media : [],
      repliesCount: Number(post.replies_count ?? 0),
      reblogsCount: Number(post.reblogs_count ?? 0),
      favouritesCount: Number(post.favourites_count ?? 0),
      source,
    }))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}
