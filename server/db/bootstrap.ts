import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "./index";
import { seedDemoProfile } from "./seed";

const MAX_RETRIES = 30;
const RETRY_DELAY_MS = 1000;

async function waitForDatabase() {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await db.execute(sql`select 1`);
      return;
    } catch (err) {
      if (attempt === MAX_RETRIES) {
        throw err;
      }
      console.log(`[bootstrap] Waiting for PostgreSQL (${attempt}/${MAX_RETRIES})...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

async function main() {
  await waitForDatabase();
  console.log("[bootstrap] Running Drizzle migrations...");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("[bootstrap] Seeding demo profile if needed...");
  await seedDemoProfile();
  console.log("[bootstrap] Complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("[bootstrap] Failed:", err);
  process.exit(1);
});
