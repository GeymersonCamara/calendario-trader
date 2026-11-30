import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "@/lib/db/schema";

export type Database = NeonHttpDatabase<typeof schema>;

const globalStore = globalThis as unknown as {
  calendarioDb?: Promise<Database>;
};

function useLocalDatabase(url: string | undefined) {
  return !url || url === "pglite";
}

async function openDatabase(): Promise<Database> {
  const url = process.env.DATABASE_URL?.trim();

  if (useLocalDatabase(url)) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL não está configurada.");
    }
    return openPglite();
  }

  return drizzleNeon(neon(url!), { schema });
}

async function openPglite(): Promise<Database> {
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  await client.waitReady;
  const initSql = readFileSync(path.join(process.cwd(), "sql", "init.sql"), "utf8");
  await client.exec(initSql);
  return drizzlePglite(client, { schema }) as unknown as Database;
}

export function getDb(): Promise<Database> {
  if (!globalStore.calendarioDb) {
    globalStore.calendarioDb = openDatabase().catch((error: unknown) => {
      globalStore.calendarioDb = undefined;
      throw error;
    });
  }
  return globalStore.calendarioDb;
}
