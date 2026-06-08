import { classifyWithGemini } from "../classify/geminiClassifier.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  const sample = process.argv.slice(2).join(" ") || "We will impose major tariffs on steel and aluminum imports from China.";
  const result = await classifyWithGemini(sample);
  logger.info({ event: "test_classify_result", result }, "Gemini classification test completed");
}

main().catch((error) => {
  logger.error({ err: error }, "Gemini classification test failed");
  process.exitCode = 1;
});
