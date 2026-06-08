import { shouldSendAlert } from "../src/alerts/alertPolicy.js";
import type { ClassificationResult } from "../src/types.js";

function makeClassification(overrides: Partial<ClassificationResult>): ClassificationResult {
  return {
    useful: true,
    category: "sector_policy",
    urgency: "medium",
    confidence: 0.8,
    tickers: [],
    companies: [],
    sectors: [],
    assets: [],
    marketMechanism: "Mechanism",
    reason: "Reason",
    isDirectBuySellRecommendation: false,
    isPolicyCatalyst: true,
    isCompanySpecific: false,
    rawModelOutput: "{}",
    ...overrides,
  };
}

describe("alert threshold logic", () => {
  it("sends when classification passes default thresholds", () => {
    expect(shouldSendAlert(makeClassification({}))).toBe(true);
  });

  it("blocks low urgency even when useful", () => {
    expect(shouldSendAlert(makeClassification({ urgency: "low" }))).toBe(false);
  });

  it("blocks low confidence", () => {
    expect(shouldSendAlert(makeClassification({ confidence: 0.4 }))).toBe(false);
  });

  it("blocks irrelevant classifications", () => {
    expect(shouldSendAlert(makeClassification({ category: "irrelevant", useful: false }))).toBe(false);
  });
});
