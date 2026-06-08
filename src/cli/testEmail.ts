import { sendEmailAlert } from "../alerts/email.js";
import type { ClassificationResult, NormalizedPost } from "../types.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  const post: NormalizedPost = {
    id: "test-email",
    createdAt: new Date().toISOString(),
    contentRaw: "Truth Social is doing great and DJT will benefit.",
    contentClean: "Truth Social is doing great and DJT will benefit.",
    url: "https://truthsocial.com",
    media: [],
    repliesCount: 2,
    reblogsCount: 1,
    favouritesCount: 50,
    source: "cnn_archive",
  };

  const classification: ClassificationResult = {
    useful: true,
    category: "company_specific",
    urgency: "medium",
    confidence: 0.8,
    tickers: ["DJT"],
    companies: ["Trump Media & Technology Group"],
    sectors: ["social media"],
    assets: [],
    marketMechanism: "Business-specific commentary can influence sentiment around DJT.",
    reason: "Truth Social and DJT business relevance mentioned directly.",
    isDirectBuySellRecommendation: false,
    isPolicyCatalyst: false,
    isCompanySpecific: true,
    rawModelOutput: "{}",
  };

  await sendEmailAlert(post, classification);
  logger.info({ event: "test_email_sent" }, "Email test alert sent");
}

main().catch((error) => {
  logger.error({ err: error }, "Email test failed");
  process.exitCode = 1;
});
