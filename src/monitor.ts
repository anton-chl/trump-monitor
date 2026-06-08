import { appConfig } from "./config.js";
import { shouldSendAlert } from "./alerts/alertPolicy.js";
import { buildDiscordPayloadWithOptions, sendDiscordAlert } from "./alerts/discord.js";
import { sendEmailAlert } from "./alerts/email.js";
import { classifyWithGemini } from "./classify/geminiClassifier.js";
import { detectTickers, keywordPrefilter } from "./classify/prefilter.js";
import {
  getKnownPostIds,
  getPostCount,
  hasAlert,
  hasClassification,
  insertClassification,
  insertPosts,
  recordAlertAttempt,
} from "./db/repository.js";
import { fetchArchive } from "./poller/fetchArchive.js";
import { fetchDirectTruthSocialPosts } from "./poller/directTruthSocialFallback.js";
import { normalizePosts } from "./poller/normalizePosts.js";
import type { ClassificationResult, NormalizedPost } from "./types.js";
import { logger } from "./utils/logger.js";
import { sleep } from "./utils/sleep.js";

function makeLocalClassification(input: Partial<ClassificationResult>): ClassificationResult {
  return {
    useful: false,
    category: "irrelevant",
    urgency: "low",
    confidence: 1,
    tickers: [],
    companies: [],
    sectors: [],
    assets: [],
    marketMechanism: "",
    reason: "",
    isDirectBuySellRecommendation: false,
    isPolicyCatalyst: false,
    isCompanySpecific: false,
    rawModelOutput: "",
    ...input,
  };
}

async function sendWithRetry(action: () => Promise<void>): Promise<void> {
  let attempt = 0;
  let delayMs = 1_000;

  while (attempt < 3) {
    try {
      await action();
      return;
    } catch (error) {
      attempt += 1;
      if (attempt >= 3) {
        throw error;
      }

      await sleep(delayMs);
      delayMs *= 2;
    }
  }
}

async function fetchPrimaryOrFallback() {
  try {
    return await fetchArchive();
  } catch (error) {
    logger.error({ err: error }, "Primary archive fetch failed");
    if (!appConfig.enableDirectTruthSocialFallback) {
      throw error;
    }

    logger.warn({ event: "using_direct_truthsocial_fallback" }, "Attempting direct Truth Social fallback");
    return fetchDirectTruthSocialPosts();
  }
}

async function classifyPost(post: NormalizedPost): Promise<ClassificationResult> {
  if (!post.contentClean && post.media.length > 0) {
    return makeLocalClassification({
      category: "media_only",
      urgency: "low",
      confidence: 1,
      reason: "media_only",
      marketMechanism: "No text content to classify in v1.",
    });
  }

  if (!post.contentClean) {
    return makeLocalClassification({
      category: "irrelevant",
      urgency: "low",
      confidence: 1,
      reason: "empty_text",
    });
  }

  const prefilter = keywordPrefilter(post.contentClean);
  if (!prefilter.matched) {
    return makeLocalClassification({
      category: "irrelevant",
      urgency: "low",
      confidence: 0.95,
      tickers: detectTickers(post.contentClean),
      reason: "prefilter_miss",
    });
  }

  try {
    return await classifyWithGemini(post.contentClean);
  } catch (error) {
    logger.error({ err: error, postId: post.id }, "Gemini classification failed");
    return makeLocalClassification({
      category: "failed_model_call",
      urgency: "low",
      confidence: 0,
      tickers: prefilter.tickers,
      reason: "failed_model_call",
      marketMechanism: "Model call failed; no alert sent.",
      rawModelOutput: error instanceof Error ? error.message : String(error),
    });
  }
}

async function deliverAlerts(post: NormalizedPost, classification: ClassificationResult): Promise<number> {
  const shouldPingEveryone = shouldSendAlert(classification);
  let sent = 0;

  if (appConfig.discordWebhookUrl && !(await hasAlert(post.id, "discord"))) {
    try {
      await sendWithRetry(() =>
        sendDiscordAlert(
          appConfig.discordWebhookUrl,
          buildDiscordPayloadWithOptions(post, classification, { mentionEveryone: shouldPingEveryone }),
        ),
      );
      await recordAlertAttempt({ postId: post.id, channel: "discord", status: "sent" });
      sent += 1;
    } catch (error) {
      await recordAlertAttempt({
        postId: post.id,
        channel: "discord",
        status: "failed",
        error: error instanceof Error ? error.message : String(error),
      });
      logger.error({ err: error, postId: post.id }, "Discord alert failed");
    }
  }

  if (shouldPingEveryone && (appConfig.emailEnabled || appConfig.smtpEnabled) && !(await hasAlert(post.id, "email"))) {
    try {
      await sendWithRetry(() => sendEmailAlert(post, classification));
      await recordAlertAttempt({ postId: post.id, channel: "email", status: "sent" });
      sent += 1;
    } catch (error) {
      await recordAlertAttempt({
        postId: post.id,
        channel: "email",
        status: "failed",
        error: error instanceof Error ? error.message : String(error),
      });
      logger.error({ err: error, postId: post.id }, "Email alert failed");
    }
  }

  return sent;
}

export async function runMonitorCycle(options?: {
  backfillMode?: boolean;
  allowAlertsInBackfill?: boolean;
}): Promise<{
  fetched: number;
  newPosts: number;
  prefilterPassed: number;
  classified: number;
  alertsSent: number;
  seeded: boolean;
}> {
  logger.info({ event: "poll_started" }, "Poll started");

  const archive = await fetchPrimaryOrFallback();
  const normalized = normalizePosts(archive.posts, archive.source);

  logger.info({ event: "archive_fetched", source: archive.source, postsFound: normalized.length }, "Archive fetched");

  const isBackfill = options?.backfillMode ?? appConfig.backfillMode;
  const allowAlertsInBackfill = options?.allowAlertsInBackfill ?? appConfig.backfillAlerts;
  const postCount = await getPostCount();

  if (postCount === 0 && !isBackfill) {
    await insertPosts(normalized);
    logger.info({ event: "first_run_seeded", postsSeeded: normalized.length }, "First run seeding completed without alerts");
    return {
      fetched: normalized.length,
      newPosts: 0,
      prefilterPassed: 0,
      classified: 0,
      alertsSent: 0,
      seeded: true,
    };
  }

  const knownIds = await getKnownPostIds(normalized.map((post) => post.id));
  const newPosts = normalized.filter((post) => !knownIds.has(post.id));

  await insertPosts(newPosts);

  let prefilterPassed = 0;
  let classified = 0;
  let alertsSent = 0;

  for (const post of newPosts) {
    if (await hasClassification(post.id)) {
      continue;
    }

    const prefilter = post.contentClean ? keywordPrefilter(post.contentClean) : { matched: false, matchedKeywords: [], tickers: [] };
    if (prefilter.matched) {
      prefilterPassed += 1;
    }

    const classification = await classifyPost(post);
    await insertClassification(post.id, classification);
    classified += 1;

    if (!isBackfill || allowAlertsInBackfill) {
      alertsSent += await deliverAlerts(post, classification);
    }
  }

  logger.info(
    {
      event: "poll_completed",
      postsFound: normalized.length,
      newPosts: newPosts.length,
      prefilterPassed,
      classified,
      alertsSent,
    },
    "Poll completed",
  );

  return {
    fetched: normalized.length,
    newPosts: newPosts.length,
    prefilterPassed,
    classified,
    alertsSent,
    seeded: false,
  };
}
