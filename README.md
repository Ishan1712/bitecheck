# bitecheck

A calorie and macro tracker for home-cooked food that no public database
covers, built around Maharashtrian home recipes. You enter each recipe once
as raw ingredients, weigh your plate, and log it in grams. It also tracks
training, steps and weight, and it corrects its own calorie target from your
real weight trend.

It runs as a single-user, passcode-protected PWA: Next.js on Vercel and
Postgres on Neon. Locally it needs no database server.

## What it does

| Area | What's there |
|---|---|
| Food | Ingredients sourced from IFCT 2017, USDA FoodData Central or pack labels, with protein, carbs (net of fibre), fat, fibre, sugar, saturated fat, sodium, potassium, calcium and iron |
| Recipes | Raw ingredients, then cooked yield, then a per-100 g profile. Restaurant dishes are kept as flagged estimates |
| Logging | Quick-add ranked by meal and recency; gram keypad, unit stepper, or cup/glass measures with pictures |
| Offline | Writes queue in IndexedDB and replay safely when the connection returns |
| Today | Protein-first macro rings, a nutrient panel against ICMR-NIN 2020 / WHO daily values, and the energy balance (burned − eaten) |
| Training | Set logging with an exercise library, treadmill (ACSM walking equation), cricket and other MET-based sessions, and steps with the treadmill steps taken out |
| Body | Weigh-ins; waist, neck and hip; US Navy body fat (male and female formulas) |
| Trends | 7-day average weight, projection to the goal, and a weekly review |
| Adaptive TDEE | Burn measured from logged intake against the weight trend, with an error band; it can move the target by up to 150 kcal a week |
| Profile | Sex, age, height, weight and usual week feed Mifflin-St Jeor, the plan and the macro targets |

## Two rules the data model is built on

**Cooked weight, not raw.** Water leaves the pot, so weighing your serving
tells you *how much* you ate, not *how concentrated* it is. A recipe's
per-100 g profile divides by the cooked batch weight. When that weight wasn't
measured, a published yield factor is used and the dish is flagged
`estimated`.

**`food_log` stores snapshots, not joins.** Each entry's calories and
nutrients are stored as plain values in its own row. Correcting a recipe
later doesn't rewrite past entries; if it did, the adaptive-TDEE history
would silently change.

## Getting started

Requires Node 20+.

```bash
npm install
npm run db:setup    # migrate, seed foods, import the exercise library
npm run dev         # http://localhost:3000
```

Locally, with `DATABASE_URL` unset, everything uses PGlite (Postgres compiled
to WASM) in `./.pglite`. PGlite allows one process at a time, so stop the dev
server before running a script against the same folder.

In development the passcode is only checked when `BITECHECK_PASSCODE` is set;
a production build refuses to serve without one. Open **Profile** first: until you save your own details, the numbers come from
starting values.

To try it with nine weeks of synthetic history in a separate database:

```bash
PGLITE_DIR=./.pglite-demo npm run db:setup
PGLITE_DIR=./.pglite-demo npm run db:demo
PGLITE_DIR=./.pglite-demo npm run dev
```

## Commands

| Command | What it does |
|---|---|
| `npm test` | Unit tests: recipe resolver, energy engine, plan, trends, adaptive TDEE, dates |
| `npm run verify` | Recipe edit round-trip against the real database |
| `npm run db:generate` | New migration in `migrations/` after editing `src/db/schema.ts` |
| `npm run db:push` | JSON backup of every logged row to `backups/`, then migrate |
| `npm run db:seed -- --add-new` | Add new foods and update ingredient nutrients; leaves recipes and logs alone |
| `npm run db:seed -- --force` | Replace all recipes (refuses without `--force` once any exist) |
| `npm run db:backfill-nutrients` | Fill micronutrient columns on old log entries (kcal and macros untouched) |
| `npm run db:exercises` | Import the exercise library (add `-- --images` for local image copies) |

## Project layout

```
src/
  app/              routes: Today (/), history, recipes, ingredients, measures,
                    train, body, trends, profile, login
  app/api/          JSON write endpoints (log, train, food, containers, exercise, login)
  components/       UI components
  db/               Drizzle schema and connection (Neon or PGlite)
  lib/              pure logic and queries
    nutrition.ts    recipe resolver and energy engine (no I/O, tested)
    plan.ts         starting calorie and macro targets from the profile
    trend.ts        weight trend, projections, adaptive TDEE
    daily-values.ts nutrient targets and their sources
    queue.ts        offline write queue
  seed/             ingredients, recipes and portions, with sources
  middleware.ts     passcode check
migrations/         Postgres migrations, applied on every deploy
scripts/            migrate, seed, backups, demo data, exercise import
public/             PWA icons and service worker
```

## Deploying (Vercel + Neon)

Pages and API routes all run on Vercel; there is no separate backend.

1. Create a Neon project and copy its **pooled** connection string.
2. Import this repository in Vercel.
3. Set environment variables:
   - `DATABASE_URL`: the Neon pooled URL.
   - `BITECHECK_PASSCODE`: a long passcode. It is the only lock on the app.
   - Optional: `NEXT_PUBLIC_BITECHECK_TZ` (default `Asia/Kolkata`).
4. Deploy. Vercel runs the `vercel-build` script, which applies `migrations/` and then builds.
5. Seed once from your machine:
   ```bash
   DATABASE_URL=<neon url> npm run db:seed
   DATABASE_URL=<neon url> npm run db:exercises
   ```

Calendar dates follow `NEXT_PUBLIC_BITECHECK_TZ`, not the server clock.
Vercel runs in UTC, which would otherwise file a 1 am snack under the
previous day.

See [.env.example](.env.example) for every variable.

## Design notes

**Writes go through an API route, not server actions.** A write made offline
has to survive in IndexedDB and be replayed later, so it needs a plain JSON
endpoint and a `clientId` that stops a replay from counting twice. A missing
meal is worse than a wrong one: adaptive TDEE would blame the unexplained
weight change on your metabolism.

**Strength and calories are kept apart.** Sets × reps × weight records
strength progress; duration × MET gives calories, net of resting burn. No
validated formula turns tonnage into kcal, so the app doesn't invent one.

**Formulas and sources**
- BMR: Mifflin-St Jeor.
- Body fat: US Navy.
- Walking and treadmill: ACSM metabolic equations.
- Sessions: 2024 Compendium of Physical Activities METs, minus the resting MET.
- Digestion: 10% of intake (TEF).
- Daily values: ICMR-NIN 2020 and WHO.

## Exercise library

Exercise data comes from
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public
domain). The form images' licence is unclear, so this repository doesn't
include them. The app loads them from that project's GitHub, and
`npm run db:exercises -- --images` downloads copies for local use only
(gitignored).
