export type SourceType = "cnn_archive" | "truthsocial_direct";

export interface RawArchivePost {
  id: string;
  created_at: string;
  content?: string | null;
  url?: string | null;
  media?: string[] | null;
  replies_count?: number | null;
  reblogs_count?: number | null;
  favourites_count?: number | null;
}

export interface NormalizedPost {
  id: string;
  createdAt: string;
  contentRaw: string;
  contentClean: string;
  url: string;
  media: string[];
  repliesCount: number;
  reblogsCount: number;
  favouritesCount: number;
  source: SourceType;
}

export type ClassificationCategory =
  | "direct_stock_call"
  | "company_specific"
  | "sector_policy"
  | "macro_policy"
  | "crypto"
  | "commodity"
  | "market_structure"
  | "irrelevant"
  | "media_only"
  | "failed_model_call";

export type ClassificationUrgency = "low" | "medium" | "high";

export interface ClassificationResult {
  useful: boolean;
  category: ClassificationCategory;
  urgency: ClassificationUrgency;
  confidence: number;
  tickers: string[];
  companies: string[];
  sectors: string[];
  assets: string[];
  marketMechanism: string;
  reason: string;
  isDirectBuySellRecommendation: boolean;
  isPolicyCatalyst: boolean;
  isCompanySpecific: boolean;
  rawModelOutput: string;
}

export interface PrefilterResult {
  matched: boolean;
  matchedKeywords: string[];
  tickers: string[];
}

export interface ArchiveFetchResult {
  posts: RawArchivePost[];
  fetchedAt: string;
  source: SourceType;
}
