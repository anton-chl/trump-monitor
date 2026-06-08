import { buildDiscordPayloadWithOptions } from "../src/alerts/discord.js";
import type { ClassificationResult, NormalizedPost } from "../src/types.js";

function makePost(overrides: Partial<NormalizedPost> = {}): NormalizedPost {
  return {
    id: "post-1",
    createdAt: "2026-06-06T00:00:00.000Z",
    contentRaw: "Tariffs on autos.",
    contentClean: "Tariffs on autos.",
    url: "https://truthsocial.com/@realDonaldTrump/posts/1",
    media: [],
    repliesCount: 1,
    reblogsCount: 2,
    favouritesCount: 3,
    source: "cnn_archive",
    ...overrides,
  };
}

function makeClassification(overrides: Partial<ClassificationResult> = {}): ClassificationResult {
  return {
    useful: true,
    category: "sector_policy",
    urgency: "high",
    confidence: 0.9,
    tickers: [],
    companies: [],
    sectors: ["autos"],
    assets: [],
    marketMechanism: "Tariffs change import costs.",
    reason: "Direct tariff signal.",
    isDirectBuySellRecommendation: false,
    isPolicyCatalyst: true,
    isCompanySpecific: false,
    rawModelOutput: "{}",
    ...overrides,
  };
}

describe("Discord payload mentions", () => {
  it("adds @everyone only when requested", () => {
    const payload = buildDiscordPayloadWithOptions(makePost(), makeClassification(), { mentionEveryone: true });

    expect(payload.content).toBe("@everyone");
    expect(payload.allowed_mentions).toEqual({ parse: ["everyone"] });
  });

  it("omits @everyone for non-useful post broadcasts", () => {
    const payload = buildDiscordPayloadWithOptions(
      makePost(),
      makeClassification({ useful: false, category: "irrelevant", urgency: "low", confidence: 0.2 }),
      { mentionEveryone: false },
    );

    expect(payload.content).toBeUndefined();
    expect(payload.allowed_mentions).toBeUndefined();
  });
});
