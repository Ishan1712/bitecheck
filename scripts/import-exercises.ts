/* Import free-exercise-db — 873 exercises with form images.
 *
 * The JSON is public domain. The images' licence is unclear (an open issue has
 * sat unanswered since 2023), so this repository never includes them: the app
 * links to them on GitHub, and --images downloads copies for local use only.
 *
 *   npm run db:exercises                           # data only (the deployed app
 *                                                  # loads images from GitHub)
 *   npx tsx scripts/import-exercises.ts --images   # + ~80 MB of local images;
 *                                                  # then set NEXT_PUBLIC_EXERCISE_IMG_BASE=/exercises
 */
import { openDb } from "./db";
import { exercises } from "../src/db/schema";
import { BAND_EXERCISES } from "../src/seed/band-exercises";
import { mkdir, writeFile, rm, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const SRC  = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const TAR  = "https://codeload.github.com/yuhonas/free-exercise-db/tar.gz/refs/heads/main";
const PUB  = path.join(process.cwd(), "public", "exercises");

type Lib = {
  id?: string; name: string; force?: string|null; level?: string; mechanic?: string|null;
  equipment?: string|null; primaryMuscles: string[]; secondaryMuscles: string[];
  instructions: string[]; category: string; images?: string[];
};

/** Library category → our domain + a 2024-Compendium MET (reference only;
 *  session calories come from the session's own effort). Strength work is
 *  02054, a normal multi-exercise session at 3.5; heavy disciplines are 02050. */
const MAP: Record<string, { category: "cardio"|"lifting"; met: number }> = {
  strength:                { category:"lifting", met:3.5 },
  powerlifting:            { category:"lifting", met:6.0 },
  "olympic weightlifting": { category:"lifting", met:6.0 },
  strongman:               { category:"lifting", met:6.0 },
  plyometrics:             { category:"cardio",  met:8.0 },
  cardio:                  { category:"cardio",  met:7.0 },
  stretching:              { category:"cardio",  met:2.3 },
};

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  const wantImages = process.argv.includes("--images");

  console.log("Fetching exercise data…");
  const lib: Lib[] = await (await fetch(SRC)).json();
  console.log(`  ${lib.length} exercises`);

  if (wantImages) await fetchImages();

  const haveImages = existsSync(PUB);
  const { db, close, where } = await openDb();
  console.log(`  writing to ${where}`);

  const rows: (typeof exercises.$inferInsert)[] = [];
  let withImg = 0;
  const seen = new Set<string>();
  for (const e of lib) {
    const id = e.id ?? slug(e.name);
    const m = MAP[e.category] ?? { category: "lifting" as const, met: 3.5 };
    const imgs = (e.images ?? []).map(rel => `/exercises/${rel}`);
    if (imgs.length) withImg++;
    if (seen.has(id)) continue;
    seen.add(id);
    rows.push({
      id, name: e.name, category: m.category, libCategory: e.category, met: m.met,
      usesAcsm: false,
      equipment: e.equipment ?? null, force: e.force ?? null,
      mechanic: e.mechanic ?? null, level: e.level ?? null,
      primaryMuscles: JSON.stringify(e.primaryMuscles ?? []),
      secondaryMuscles: JSON.stringify(e.secondaryMuscles ?? []),
      instructions: JSON.stringify(e.instructions ?? []),
      imageStart: imgs[0] ?? null, imageEnd: imgs[1] ?? imgs[0] ?? null,
    });
  }

  /* Cardio presets — these use ACSM, not a flat MET, so calories re-derive
     from speed and incline as weight drops. */
  const PRESETS = [
    { id:"treadmill", name:"Treadmill — walk/incline", category:"cardio" as const, met:7.4, usesAcsm:true,
      libCategory:"cardio", equipment:"machine" },
    { id:"steps", name:"Daily steps", category:"steps" as const, met:3.0, usesAcsm:false,
      libCategory:"cardio", equipment:null },
  ];
  for (const p of PRESETS) {
    rows.push({
      ...p, force:null, mechanic:null, level:null,
      primaryMuscles:"[]", secondaryMuscles:"[]", instructions:"[]",
      imageStart:null, imageEnd:null,
    });
  }

  // Our own resistance-band moves (src/seed/band-exercises.ts) live in the
  // same table, so a re-import must put them back.
  for (const e of BAND_EXERCISES) if (!seen.has(e.id)) rows.push(e);

  // exercise_log keeps plain exercise ids (no foreign key), so replacing the
  // library never touches logged sets. One transaction, inserted in chunks.
  await db.transaction(async tx => {
    await tx.delete(exercises);
    for (let i = 0; i < rows.length; i += 200) await tx.insert(exercises).values(rows.slice(i, i + 200));
  });

  console.log(`\n  imported ${rows.length} exercises (${PRESETS.length} presets)`);
  console.log(`  images    ${withImg} exercises have form images — ${haveImages
    ? "local copies in public/exercises"
    : "served from GitHub (no local download)"}`);
  await close();
}

async function fetchImages() {
  console.log("Downloading images (~80 MB, one tarball rather than 1,746 requests)…");
  const tmp = path.join(process.cwd(), ".tmp-exdb");
  await rm(tmp, { recursive: true, force: true });
  await mkdir(tmp, { recursive: true });

  const res = await fetch(TAR);
  if (!res.ok) throw new Error(`Tarball download failed: HTTP ${res.status}`);
  const tarPath = path.join(tmp, "repo.tar.gz");
  await writeFile(tarPath, Buffer.from(await res.arrayBuffer()));

  await run("tar", ["-xzf", tarPath, "-C", tmp]);
  const [root] = (await readdir(tmp)).filter(f => f.startsWith("free-exercise-db-"));
  const from = path.join(tmp, root, "exercises");
  await rm(PUB, { recursive: true, force: true });
  await mkdir(path.dirname(PUB), { recursive: true });
  await run("cp", ["-R", from, PUB]);
  await rm(tmp, { recursive: true, force: true });

  // The repo ships a per-exercise .json beside each folder; we already have
  // that data in the database, and it's ~20 MB of dead weight on disk.
  let pruned = 0;
  for (const f of await readdir(PUB)) {
    if (f.endsWith(".json")) { await rm(path.join(PUB, f), { force: true }); pruned++; }
  }
  const dirs = (await readdir(PUB)).length;
  console.log(`  ${dirs} image folders written to public/exercises/ (pruned ${pruned} redundant json)`);
}

main().catch(e => { console.error(e); process.exit(1); });
