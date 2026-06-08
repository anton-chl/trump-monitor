import { migrateDatabase } from "../db/migrate.js";
import { runMonitorCycle } from "../monitor.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  migrateDatabase();
  const summary = await runMonitorCycle({
    backfillMode: true,
    allowAlertsInBackfill: process.env.BACKFILL_ALERTS === "true",
  });

  logger.info({ event: "backfill_completed", ...summary }, "Backfill cycle completed");
}

main().catch((error) => {
  logger.error({ err: error }, "Backfill failed");
  process.exitCode = 1;
});
