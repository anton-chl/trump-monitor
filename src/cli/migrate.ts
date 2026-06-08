import { migrateDatabase } from "../db/migrate.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  migrateDatabase();
  logger.info({ event: "db_migrated" }, "Database migrations applied");
}

main().catch((error) => {
  logger.error({ err: error }, "Database migration failed");
  process.exitCode = 1;
});
