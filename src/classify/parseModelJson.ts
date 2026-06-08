import { z } from "zod";
import type { ClassificationResult } from "../types.js";

const modelSchema = z.object({
  useful: z.boolean(),
  category: z.enum([
    "direct_stock_call",
    "company_specific",
    "sector_policy",
    "macro_policy",
    "crypto",
    "commodity",
    "market_structure",
    "irrelevant",
  ]),
  urgency: z.enum(["low", "medium", "high"]),
  confidence: z.number().min(0).max(1),
  tickers: z.array(z.string()),
  companies: z.array(z.string()),
  sectors: z.array(z.string()),
  assets: z.array(z.string()),
  marketMechanism: z.string().max(200),
  reason: z.string().max(200),
  isDirectBuySellRecommendation: z.boolean(),
  isPolicyCatalyst: z.boolean(),
  isCompanySpecific: z.boolean(),
});

function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  throw new Error("Model output does not contain JSON");
}

export function parseModelJson(raw: string): ClassificationResult {
  const parsed = modelSchema.parse(JSON.parse(extractJson(raw)));

  return {
    ...parsed,
    rawModelOutput: raw,
    tickers: parsed.tickers.map((ticker) => ticker.trim()).filter(Boolean),
    companies: parsed.companies.map((company) => company.trim()).filter(Boolean),
    sectors: parsed.sectors.map((sector) => sector.trim()).filter(Boolean),
    assets: parsed.assets.map((asset) => asset.trim()).filter(Boolean),
    marketMechanism: parsed.marketMechanism.trim(),
    reason: parsed.reason.trim(),
  };
}
