import { eq } from "drizzle-orm";
import { db } from "./client.js";
import { appState } from "./schema.js";

export async function getState(key: string): Promise<string | null> {
  const row = await db.query.appState.findFirst({
    where: eq(appState.key, key),
  });

  return row?.value ?? null;
}

export async function setState(key: string, value: string): Promise<void> {
  await db
    .insert(appState)
    .values({
      key,
      value,
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: appState.key,
      set: {
        value,
        updatedAt: new Date().toISOString(),
      },
    });
}
