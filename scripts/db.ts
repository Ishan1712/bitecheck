/* Database handle for command-line scripts. Same choice as src/db: DATABASE_URL
 * → node-postgres (Neon), unset → local PGlite in ./.pglite. Scripts must call
 * close() so the process exits. */
import * as schema from "../src/db/schema";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

export type ScriptDb = NodePgDatabase<typeof schema>;

export async function openDb(): Promise<{ db: ScriptDb; close: () => Promise<void>; where: string }> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: url, max: 2 });
    return { db: drizzle(pool, { schema }), close: () => pool.end(), where: new URL(url).host };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR ?? "./.pglite";
  const client = new PGlite(dir);
  return {
    db: drizzle(client, { schema }) as unknown as ScriptDb,
    close: () => client.close(),
    where: `${dir} (local PGlite)`,
  };
}
