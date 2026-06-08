import type { ClassificationResult, NormalizedPost } from "../types.js";

function toEmbedColor(urgency: ClassificationResult["urgency"]): number {
  switch (urgency) {
    case "high":
      return 0xe03131;
    case "medium":
      return 0xf08c00;
    default:
      return 0x1c7ed6;
  }
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

export function buildDiscordPayload(post: NormalizedPost, classification: ClassificationResult) {
  return buildDiscordPayloadWithOptions(post, classification, { mentionEveryone: false });
}

export function buildDiscordPayloadWithOptions(
  post: NormalizedPost,
  classification: ClassificationResult,
  options: { mentionEveryone?: boolean } = {},
) {
  const mentionEveryone = options.mentionEveryone ?? false;

  return {
    content: mentionEveryone ? "@everyone" : undefined,
    allowed_mentions: mentionEveryone ? { parse: ["everyone"] } : undefined,
    embeds: [
      {
        title: "Trump Market Signal",
        color: toEmbedColor(classification.urgency),
        url: post.url || undefined,
        fields: [
          { name: "Urgency", value: classification.urgency.toUpperCase(), inline: true },
          { name: "Category", value: classification.category, inline: true },
          { name: "Confidence", value: classification.confidence.toFixed(2), inline: true },
          { name: "Tickers", value: truncate(classification.tickers.join(", ") || "-", 1024), inline: false },
          { name: "Companies", value: truncate(classification.companies.join(", ") || "-", 1024), inline: false },
          { name: "Sectors", value: truncate(classification.sectors.join(", ") || "-", 1024), inline: false },
          { name: "Assets", value: truncate(classification.assets.join(", ") || "-", 1024), inline: false },
          { name: "Market Mechanism", value: truncate(classification.marketMechanism || "-", 1024), inline: false },
          { name: "Reason", value: truncate(classification.reason || "-", 1024), inline: false },
          { name: "Post", value: truncate(post.contentClean || "(empty text)", 1024), inline: false },
          { name: "Post URL", value: truncate(post.url || "-", 1024), inline: false },
          {
            name: "Created",
            value: post.createdAt,
            inline: true,
          },
          {
            name: "Engagement",
            value: `Replies ${post.repliesCount} | Reblogs ${post.reblogsCount} | Favorites ${post.favouritesCount}`,
            inline: false,
          },
        ],
        footer: {
          text: `Source: ${post.source}`,
        },
      },
    ],
  };
}

export async function sendDiscordAlert(webhookUrl: string, payload: unknown): Promise<void> {
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Discord webhook failed with status ${response.status}: ${body}`);
  }
}
