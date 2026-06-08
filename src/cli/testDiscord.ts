import { appConfig } from "../config.js";
import { buildDiscordPayloadWithOptions, sendDiscordAlert } from "../alerts/discord.js";
import type { ClassificationResult, NormalizedPost } from "../types.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  if (!appConfig.discordWebhookUrl) {
    throw new Error("DISCORD_WEBHOOK_URL is not configured");
  }

  const post: NormalizedPost = {
    id: "test-discord",
    createdAt: new Date().toISOString(),
    contentRaw: "Tariffs on autos and chips are coming.",
    contentClean: "Tariffs on autos and chips are coming.",
    url: "https://truthsocial.com",
    media: [],
    repliesCount: 10,
    reblogsCount: 5,
    favouritesCount: 100,
    source: "cnn_archive",
  };

  const classification: ClassificationResult = {
    useful: true,
    category: "sector_policy",
    urgency: "high",
    confidence: 0.91,
    tickers: [],
    companies: [],
    sectors: ["autos", "semiconductors"],
    assets: [],
    marketMechanism: "Tariffs can change import costs and sector margins quickly.",
    reason: "Direct tariff policy signal affecting public sectors.",
    isDirectBuySellRecommendation: false,
    isPolicyCatalyst: true,
    isCompanySpecific: false,
    rawModelOutput: "{}",
  };

  await sendDiscordAlert(
    appConfig.discordWebhookUrl,
    buildDiscordPayloadWithOptions(post, classification, { mentionEveryone: true }),
  );
  logger.info({ event: "test_discord_sent" }, "Discord test alert sent");
}

main().catch((error) => {
  logger.error({ err: error }, "Discord test failed");
  process.exitCode = 1;
});
