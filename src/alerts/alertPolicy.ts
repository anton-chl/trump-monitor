import { appConfig, type Urgency } from "../config.js";
import type { ClassificationResult } from "../types.js";

const urgencyRank: Record<Urgency, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

export function shouldSendAlert(classification: ClassificationResult): boolean {
  if (!classification.useful) {
    return false;
  }

  if (classification.category === "irrelevant" || classification.category === "media_only" || classification.category === "failed_model_call") {
    return false;
  }

  return (
    urgencyRank[classification.urgency] >= urgencyRank[appConfig.minAlertUrgency] &&
    classification.confidence >= appConfig.minAlertConfidence
  );
}
