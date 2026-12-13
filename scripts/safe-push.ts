/* Backup, then migrate.
 *
 * Every row you've logged (food, training, body, TDEE history, profile, and
 * the recipe corrections) is written to backups/bitecheck_<stamp>.json before any
 * schema change is applied. Neon also keeps its own restore history, but this
 * copy is yours, on your disk, readable without any service.
 *
 *   npm run db:push        # backup → migrate
 *   npm run db:backup      # backup only
 */
import { sql } from "drizzle-orm";
import { mkdirSync, writeFileSync, readdirSync, statSync, rmSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { openDb } from "./db";
import * as s from "../src/db/schema";

const TABLES = {
  food_log: s.foodLog, workout_sessions: s.workoutSessions, exercise_log: s.exerciseLog,
  body_log: s.bodyLog, profile: s.profile, tdee_estimates: s.tdeeEstimates,
  recipes: s.recipes, recipe_items: s.recipeItems, ingredients: s.ingredients, portions: s.portions,
};

async function main() {
  const dir = path.join(process.cwd(), "backups");
  mkdirSync(dir, { recursive: true });
  const { db, close, where } = await openDb();
  const out: Record<string, unknown[]> = {};
  try {
    for (const [name, t] of Object.entries(TABLES)) {
      try { out[name] = await db.select().from(t); }
      catch {
        // The code's schema can be AHEAD of the database (a new column not
        // migrated yet — exactly when this backup matters). Read raw rows.
        try { out[name] = ((await db.execute(sql.raw(`select * from "${name}"`))) as { rows: unknown[] }).rows; }
        catch { out[name] = []; }          // table not created yet — fresh database
      }
    }
  } finally { await close(); }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const file = path.join(dir, `bitecheck_${stamp}.json`);
  writeFileSync(file, JSON.stringify({ from: where, at: new Date().toISOString(), tables: out }, null, 1));
  console.log(`Backup → ${path.relative(process.cwd(), file)}`);
  console.log("  holding: " + ["food_log","workout_sessions","exercise_log","body_log"]
    .map(t => `${t} ${out[t].length}`).join(" · "));

  // keep the newest 20
  readdirSync(dir).filter(f => f.endsWith(".json"))
    .map(f => ({ f, t: statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t).slice(20)
    .forEach(({ f }) => rmSync(path.join(dir, f)));

  if (!process.argv.includes("--backup-only")) {
    execFileSync("npx", ["tsx", "scripts/migrate.ts"], { stdio: "inherit" });
  }
}

main().catch(e => { console.error("Backup failed, nothing migrated:", e.message); process.exit(1); });
