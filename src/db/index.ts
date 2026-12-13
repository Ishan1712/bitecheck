import * as schema from "./schema";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

/* One Postgres database, two ways to reach it.
 *
 *   DATABASE_URL set   → node-postgres pool. Production on Vercel points this
 *                        at Neon's POOLED connection string.
 *   DATABASE_URL unset → PGlite, a real Postgres compiled to WASM, stored in
 *                        ./.pglite. Local dev and tests need no server at all.
 *
 * Both are Postgres, so the SQL that runs locally is the SQL that runs live.
 * The client is cached on globalThis so dev hot-reload and warm serverless
 * invocations reuse one pool instead of opening a new one per request. */

type DB = NodePgDatabase<typeof schema>;
const g = globalThis as unknown as { __bitecheckDb?: DB };

function connect(): DB {
  const url = process.env.DATABASE_URL;
  if (url) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg") as typeof import("pg");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { drizzle } = require("drizzle-orm/node-postgres") as typeof import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
    return drizzle(pool, { schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add the Neon connection string in Vercel → Settings → Environment Variables.");
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR ?? "./.pglite";
  return drizzle(new PGlite(dir), { schema }) as unknown as DB;
}

/** Connects on first use, not on import. `next build` imports every route in
 *  parallel workers to collect page data; an eager connection there would have
 *  each worker open the same local PGlite directory at once (and on Vercel,
 *  open pool connections at build time for nothing). */
export const db: DB = new Proxy({} as DB, {
  get(_, key) {
    const real = g.__bitecheckDb ?? (g.__bitecheckDb = connect());
    const v = Reflect.get(real, key, real);
    return typeof v === "function" ? v.bind(real) : v;
  },
});
export { schema };
