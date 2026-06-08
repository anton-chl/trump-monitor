import keywordConfig from "./keywordConfig.json";
import type { PrefilterResult } from "../types.js";

const tickerRegex = /\$([A-Z]{1,5})\b/g;
const keywordList = [...keywordConfig.directInvestmentTerms, ...keywordConfig.policySectorTerms];

export function detectTickers(text: string): string[] {
  return [...new Set([...text.matchAll(tickerRegex)].map((match) => match[1] ?? "").filter(Boolean))];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(normalizedText: string, keyword: string): boolean {
  const pattern = new RegExp(`(^|\\b)${escapeRegex(keyword.toLowerCase())}(\\b|$)`, "i");
  return pattern.test(normalizedText);
}

export function keywordPrefilter(text: string): PrefilterResult {
  const normalized = text.toLowerCase();
  const tickers = detectTickers(text);
  const matchedKeywords = keywordList.filter((keyword) => matchesKeyword(normalized, keyword));

  return {
    matched: tickers.length > 0 || matchedKeywords.length > 0,
    matchedKeywords,
    tickers,
  };
}

export function getKeywordConfig(): typeof keywordConfig {
  return keywordConfig;
}
