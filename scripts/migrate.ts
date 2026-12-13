/* Apply ./migrations to whichever database DATABASE_URL points at — Neon in
 * production, ./.pglite locally. Safe to run repeatedly: drizzle records what
 * it has applied in drizzle.__drizzle_migrations and skips it next time.
 *
 * Runs automatically on every Vercel build (see "vercel-build" in package.json),
 * so a schema change ships with the code that needs it. */
import path from "node:path";

async function main() {
  const folder = path.join(process.cwd(), "migrations");
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString: url, max: 1 });
    await migrate(drizzle(pool), { migrationsFolder: folder });
    await pool.end();
    console.log(`Migrations applied to ${new URL(url).host}`);
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dir = process.env.PGLITE_DIR ?? "./.pglite";
    const client = new PGlite(dir);
    await migrate(drizzle(client), { migrationsFolder: folder });
    await client.close();
    console.log(`Migrations applied to ${dir} (local PGlite)`);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
