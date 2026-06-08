import { appConfig } from "./config.js";
import { migrateDatabase } from "./db/migrate.js";
import { runMonitorCycle } from "./monitor.js";
import { logger } from "./utils/logger.js";
import { sleep } from "./utils/sleep.js";

let shuttingDown = false;

function setupSignalHandlers(): void {
  const handleSignal = (signal: NodeJS.Signals) => {
    logger.info({ event: "shutdown_requested", signal }, "Shutdown requested");
    shuttingDown = true;
  };

  process.on("SIGINT", handleSignal);
  process.on("SIGTERM", handleSignal);
}

async function main(): Promise<void> {
  migrateDatabase();
  setupSignalHandlers();

  logger.info(
    {
      event: "service_started",
      pollIntervalSeconds: appConfig.pollIntervalSeconds,
      fallbackEnabled: appConfig.enableDirectTruthSocialFallback,
    },
    "Trump market signal monitor started",
  );

  while (!shuttingDown) {
    try {
      await runMonitorCycle();
    } catch (error) {
      logger.error({ err: error }, "Monitor cycle failed");
    }

    if (shuttingDown) {
      break;
    }

    await sleep(appConfig.pollIntervalSeconds * 1_000);
  }

  logger.info({ event: "service_stopped" }, "Trump market signal monitor stopped");
}

main().catch((error) => {
  logger.error({ err: error }, "Fatal startup error");
  process.exitCode = 1;
});
