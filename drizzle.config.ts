import type { Config } from "drizzle-kit";

/* Postgres migrations live in ./migrations. (./drizzle holds the old SQLite
   migration from before the move to Neon and is no longer used.) */
export default {
  schema: "./src/db/schema.ts",
  out: "./migrations",
  dialect: "postgresql",
  ...(process.env.DATABASE_URL
    ? { dbCredentials: { url: process.env.DATABASE_URL } }
    : { driver: "pglite", dbCredentials: { url: process.env.PGLITE_DIR ?? "./.pglite" } }),
} satisfies Config;
