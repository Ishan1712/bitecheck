import { pgTable, text, integer, doublePrecision, boolean, timestamp, index } from "drizzle-orm/pg-core";

/* Postgres (Neon in production, PGlite locally). `real` is float4 in Postgres,
   so every measured quantity is double precision instead. */
const real = doublePrecision;

/* ────────────────────────────────────────────────────────────────
   Layer 1 — INGREDIENTS. Raw items, per 100 g. Sourced once, never change.
   ──────────────────────────────────────────────────────────────── */
export const ingredients = pgTable("ingredients", {
  id:        text("id").primaryKey(),
  name:      text("name").notNull(),
  nameMr:    text("name_mr"),
  group:     text("group", {
               enum: ["staple","dal","vegetable","protein","fish","dairy","fat","fruit","packaged","spice"],
             }).notNull(),
  source:    text("source", { enum: ["ifct","usda","label","derived","estimate","other"] }).notNull(),

  // per 100 g
  kcal:      real("kcal").notNull(),
  protein:   real("protein").notNull(),
  carbs:     real("carbs").notNull(),
  fat:       real("fat").notNull(),
  fiber:     real("fiber").default(0).notNull(),
  satFat:    real("sat_fat").default(0).notNull(),
  sugar:     real("sugar").default(0).notNull(),
  sodium:    real("sodium").default(0).notNull(),   // mg
  potassium: real("potassium").default(0).notNull(), // mg
  calcium:   real("calcium").default(0).notNull(),   // mg
  iron:      real("iron").default(0).notNull(),      // mg

  isLiquid:  boolean("is_liquid").default(false).notNull(),
  density:   real("density").default(1).notNull(),  // g per ml, for liquids
  notes:     text("notes"),
});

/* ────────────────────────────────────────────────────────────────
   Layer 2 — RECIPES. A cooked batch. cookedWeightG is the number that
   cannot be derived: water leaves the pot during cooking.
   ──────────────────────────────────────────────────────────────── */
export const recipes = pgTable("recipes", {
  id:              text("id").primaryKey(),
  name:            text("name").notNull(),
  nameMr:          text("name_mr"),
  mealTypes:       text("meal_types").notNull(),          // JSON string[]
  cookedWeightG:   real("cooked_weight_g").notNull(),
  /** true  → cookedWeightG was weighed
   *  false → derived from a published yield factor (Part C skipped) */
  cookedWeighed:   boolean("cooked_weighed").default(false).notNull(),
  yieldFactor:     real("yield_factor"),                  // cooked ÷ raw, when derived
  servesPieces:    integer("serves_pieces"),              // for unit-logged recipes: pieces per batch
  cookingMethod:   text("cooking_method", {
                     enum: ["pan_fry","air_fry","deep_fry","boil","pressure_cook","roast","steam","tawa","raw"],
                   }).notNull(),
  confidence:      text("confidence", { enum: ["measured","estimated","guess"] }).notNull(),
  logAs:           text("log_as", { enum: ["weight","unit"] }).default("weight").notNull(),
  notes:           text("notes"),
  updatedAt:       timestamp("updated_at", { withTimezone: true }).notNull(),
});

/* recipe_items — oil is just another row here. That is the point. */
export const recipeItems = pgTable("recipe_items", {
  id:              text("id").primaryKey(),
  recipeId:        text("recipe_id").notNull().references(() => recipes.id, { onDelete: "cascade" }),
  ingredientId:    text("ingredient_id").notNull().references(() => ingredients.id),
  rawG:            real("raw_g").notNull(),
  /** false pins an ingredient that goes in by the spoonful regardless of
   *  batch size. ANSWERED: in this kitchen oil DOES scale, so nearly
   *  everything is true — but the flag is what makes batch-scaling honest. */
  scalesWithBatch: boolean("scales_with_batch").default(true).notNull(),
  note:            text("note"),
}, (t) => [index("recipe_items_recipe_idx").on(t.recipeId)]);

/* ────────────────────────────────────────────────────────────────
   Layer 3 — PORTIONS. Standard weights for countable things.
   ──────────────────────────────────────────────────────────────── */
export const portions = pgTable("portions", {
  id:         text("id").primaryKey(),
  targetType: text("target_type", { enum: ["ingredient","recipe"] }).notNull(),
  targetId:   text("target_id").notNull(),
  label:      text("label").notNull(),          // "1 chapati", "1 katori"
  grams:      real("grams").notNull(),
  isDefault:  boolean("is_default").default(false).notNull(),
  /** ± kcal the standard costs when the item is at the edge of its size range */
  errorBand:  real("error_band").default(0).notNull(),
}, (t) => [index("portions_target_idx").on(t.targetType, t.targetId)]);

/* ────────────────────────────────────────────────────────────────
   FOOD LOG — the one non-obvious rule.
   kcal/macros are SNAPSHOT COLUMNS, not a join back to the recipe.
   Correcting a recipe next month must not rewrite this month's history.
   ──────────────────────────────────────────────────────────────── */
export const foodLog = pgTable("food_log", {
  id:         text("id").primaryKey(),
  date:       text("date").notNull(),           // YYYY-MM-DD, local
  meal:       text("meal", { enum: ["breakfast","lunch","dinner","snack"] }).notNull(),
  targetType: text("target_type", { enum: ["ingredient","recipe"] }).notNull(),
  targetId:   text("target_id").notNull(),
  label:      text("label").notNull(),          // frozen display name
  portionId:  text("portion_id"),
  qty:        real("qty").default(1).notNull(), // units, when logged by portion
  grams:      real("grams").notNull(),          // always resolved to grams

  // ── snapshot ──
  kcal:       real("kcal").notNull(),
  protein:    real("protein").notNull(),
  carbs:      real("carbs").notNull(),
  fat:        real("fat").notNull(),
  fiber:      real("fiber").default(0).notNull(),
  sugar:      real("sugar").default(0).notNull(),
  sodium:     real("sodium").default(0).notNull(),
  satFat:     real("sat_fat").default(0).notNull(),
  potassium:  real("potassium").default(0).notNull(),
  calcium:    real("calcium").default(0).notNull(),
  iron:       real("iron").default(0).notNull(),

  confidence: text("confidence", { enum: ["measured","estimated","guess"] }).notNull(),
  /** Dishes logged by their parts (lib/builds.ts): JSON [{ key, grams }]. */
  parts:      text("parts"),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull(),
}, (t) => [index("food_log_date_idx").on(t.date), index("food_log_target_idx").on(t.targetId)]);

/* ────────────────────────────────────────────────────────────────
   EXERCISE
   ──────────────────────────────────────────────────────────────── */
export const exercises = pgTable("exercises", {
  id:               text("id").primaryKey(),
  name:             text("name").notNull(),
  /** Our domain: what kind of thing this is for the calorie model. */
  category:         text("category", { enum: ["cardio","lifting","steps"] }).notNull(),
  /** The library's own category — strength, stretching, plyometrics, … */
  libCategory:      text("lib_category"),
  /** 2024 Compendium value. Drives kcal via (MET−1) × kg × 3.5 × min ÷ 200. */
  met:              real("met").notNull(),
  usesAcsm:         boolean("uses_acsm").default(false).notNull(),
  equipment:        text("equipment"),
  force:            text("force"),
  mechanic:         text("mechanic"),
  level:            text("level"),
  primaryMuscles:   text("primary_muscles"),    // JSON string[]
  secondaryMuscles: text("secondary_muscles"),  // JSON string[]
  instructions:     text("instructions"),       // JSON string[]
  imageStart:       text("image_start"),
  imageEnd:         text("image_end"),
}, (t) => [index("exercises_name_idx").on(t.name), index("exercises_category_idx").on(t.category)]);

/* Calories live HERE — duration × MET, net of BMR.
   NEVER derived from tonnage lifted; no valid formula exists for that. */
export const workoutSessions = pgTable("workout_sessions", {
  id:            text("id").primaryKey(),
  date:          text("date").notNull(),
  kind:          text("kind", { enum: ["lifting","cardio","treadmill","cricket","cycling","other"] }).notNull(),
  minutes:       real("minutes").notNull(),
  intensityMet:  real("intensity_met").notNull(),
  speedKmh:      real("speed_kmh"),             // treadmill only
  gradePct:      real("grade_pct"),             // treadmill only
  /** Steps the phone counted DURING this session (cricket, typed in from the
   *  phone's hourly chart). Already paid for by the session's MET, so they
   *  come out of everyday steps. Treadmill steps are computed instead. */
  stepsInside:   integer("steps_inside"),
  kcalNet:       real("kcal_net").notNull(),    // snapshot — what counts toward TDEE
  kcalGross:     real("kcal_gross"),           // what the machine/watch would show
  /** true once the MET was inferred from the exercises actually logged
   *  (see lib/effort.ts) rather than picked from the light/moderate/hard list */
  metDerived:    boolean("met_derived").default(false).notNull(),
  notes:         text("notes"),
}, (t) => [index("sessions_date_idx").on(t.date)]);

/* Volume tracking only — this is the strength-progression record. */
export const exerciseLog = pgTable("exercise_log", {
  id:          text("id").primaryKey(),
  sessionId:   text("session_id").notNull().references(() => workoutSessions.id, { onDelete: "cascade" }),
  exerciseId:  text("exercise_id").notNull(),
  setNo:       integer("set_no").notNull(),
  reps:        integer("reps").notNull(),
  loadKg:      real("load_kg").default(0).notNull(),
  /** Resistance bands held for this set, "red,black" (lib/bands.ts); loadKg
   *  is then their summed rating. null for weights and machines. */
  bands:       text("bands"),
}, (t) => [index("exercise_log_session_idx").on(t.sessionId)]);

/* ────────────────────────────────────────────────────────────────
   BODY
   ──────────────────────────────────────────────────────────────── */
export const bodyLog = pgTable("body_log", {
  date:        text("date").primaryKey(),
  weightKg:    real("weight_kg"),
  waistIn:     real("waist_in"),
  neckIn:      real("neck_in"),
  hipIn:       real("hip_in"),                  // women only — the female Navy equation needs it
  /* Tape measurements (lib/tape.ts), inches, one side. */
  chestIn:     real("chest_in"),
  shouldersIn: real("shoulders_in"),              // all round both shoulders
  shoulderIn:  real("shoulder_in"),               // around the upper arm over the deltoid
  bicepsIn:    real("biceps_in"),                 // flexed
  forearmIn:   real("forearm_in"),                // flexed
  wristIn:     real("wrist_in"),
  thighIn:     real("thigh_in"),
  calfIn:      real("calf_in"),
  steps:       integer("steps"),
  bodyfatPct:  real("bodyfat_pct"),             // derived, US Navy
  waterMl:     integer("water_ml").default(0).notNull(),
  notes:       text("notes"),
});

/* Single-row profile — height/age/targets, so the math engine re-derives live. */
export const profile = pgTable("profile", {
  id:            integer("id").primaryKey(),
  heightCm:      real("height_cm").notNull(),
  age:           integer("age").notNull(),
  sex:           text("sex", { enum: ["male","female"] }).notNull(),
  targetKcal:    real("target_kcal").notNull(),
  targetProtein: real("target_protein").notNull(),
  targetCarbs:   real("target_carbs").notNull(),
  targetFat:     real("target_fat").notNull(),
  targetBfPct:   real("target_bf_pct").notNull(),
  stepsBaseline: integer("steps_baseline").notNull(),
  /** Phase 5 — the daily deficit the target is built around. */
  targetDeficit: real("target_deficit").default(450).notNull(),
  /** Phase 5 — let a trustworthy adaptive-TDEE reading move targetKcal weekly. */
  autoAdjust:    boolean("auto_adjust").default(true).notNull(),
  /** Phase 5 — when the target was last moved, and from what. */
  targetSetAt:   timestamp("target_set_at", { withTimezone: true }),
  targetPrevKcal: real("target_prev_kcal"),
  /* ── "You" screen ── */
  /** Weight given at setup — used only before the first weigh-in exists. */
  weightKg:      real("weight_kg"),
  /** g protein per kg body weight (Morton 2018: 1.6; up to 2.2 in a deficit). */
  proteinPerKg:  real("protein_per_kg").default(2.0).notNull(),
  /** % of calories from fat (Helms 2014: 15–30%; AMDR 20–35%). */
  fatPct:        real("fat_pct").default(25).notNull(),
  /** The usual week, for the starting target before adaptive TDEE has data. */
  trainDaysWeek: integer("train_days_week").default(5).notNull(),
  sessionMin:    integer("session_min").default(60).notNull(),
  cricketMinWeek: integer("cricket_min_week").default(120).notNull(),
  /** Treadmill minutes a week, at your usual speed and incline. */
  treadmillMinWeek: integer("treadmill_min_week").default(75).notNull(),
  /** null until the details have been checked on the "You" screen. */
  setUpAt:       timestamp("set_up_at", { withTimezone: true }),
});

/* ────────────────────────────────────────────────────────────────
   PHASE 5 — ADAPTIVE TDEE. One row per Monday-start week, written the
   first time that week is looked at. Kept, not recomputed, so you can see
   how the estimate moved — and which ones were allowed to move the target.
   ──────────────────────────────────────────────────────────────── */
export const tdeeEstimates = pgTable("tdee_estimates", {
  weekStart:     text("week_start").primaryKey(),   // YYYY-MM-DD, Monday
  computedAt:    timestamp("computed_at", { withTimezone: true }).notNull(),
  windowStart:   text("window_start").notNull(),
  windowEnd:     text("window_end").notNull(),
  windowDays:    integer("window_days").notNull(),
  loggedDays:    integer("logged_days").notNull(),   // days in window with food logged
  weighIns:      integer("weigh_ins").notNull(),
  meanIntake:    real("mean_intake").notNull(),
  slopeKgWeek:   real("slope_kg_week").notNull(),    // trend, negative = losing
  adaptiveTdee:  real("adaptive_tdee").notNull(),
  bandKcal:      real("band_kcal").notNull(),        // ± one standard error, in kcal/day
  modelledTdee:  real("modelled_tdee").notNull(),    // what the formulas said, same days
  status:        text("status", { enum: ["ok","wide","insufficient"] }).notNull(),
  suggestedKcal: real("suggested_kcal"),
  applied:       boolean("applied").default(false).notNull(),
  note:          text("note"),
});

/* ────────────────────────────────────────────────────────────────
   YOUR OWN CUPS & GLASSES. Household containers vary a lot (chai cups run
   60–150 ml, steel glasses 150–400 ml), so the accurate answer is to weigh
   yours full of water once: 1 g of water = 1 ml. Saved here, they appear
   first whenever you measure a drink.
   ──────────────────────────────────────────────────────────────── */
export const containers = pgTable("containers", {
  id:        text("id").primaryKey(),
  label:     text("label").notNull(),
  ml:        real("ml").notNull(),
  shape:     text("shape", { enum: ["chai","cup","mug","tumbler","glass","katori","bottle"] }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

/* ────────────────────────────────────────────────────────────────
   YOUR PLAN — the week you mean to eat and train. Days are 1 (Monday)
   to 7 (Sunday). The plan itself is personal, so it lives only in the
   database (scripts/load-plan.ts loads it from a JSON file kept outside
   the repo); the code just shows it. Totals are never stored: each item
   is resolved against the current recipe, like a log entry would be.
   ──────────────────────────────────────────────────────────────── */
export const planDays = pgTable("plan_days", {
  day:    integer("day").primaryKey(),
  title:  text("title").notNull(),                    // "Push A", "Cricket or rest"
  kind:   text("kind", { enum: ["lifting","cricket","rest"] }).notNull(),
  /** Minutes of weights the session is planned for (logged when started). */
  minutes: integer("minutes"),
  cardio: text("cardio"),                             // "Incline walk 5 km/h, 12–15 %, 30 min"
  notes:  text("notes"),
});

export const planMeals = pgTable("plan_meals", {
  id:         text("id").primaryKey(),
  day:        integer("day").notNull(),
  meal:       text("meal", { enum: ["breakfast","lunch","dinner","snack"] }).notNull(),
  pos:        integer("pos").notNull(),
  targetType: text("target_type", { enum: ["ingredient","recipe"] }).notNull(),
  targetId:   text("target_id").notNull(),
  grams:      real("grams").notNull(),
  /** How to measure it without a scale — "2 chapatis", "1 cup". */
  amount:     text("amount"),
}, (t) => [index("plan_meals_day_idx").on(t.day)]);

export const planLifts = pgTable("plan_lifts", {
  id:         text("id").primaryKey(),
  day:        integer("day").notNull(),
  pos:        integer("pos").notNull(),
  exerciseId: text("exercise_id").notNull(),
  sets:       integer("sets").notNull(),
  repsLo:     integer("reps_lo").notNull(),
  repsHi:     integer("reps_hi").notNull(),
  /** Same letter = superset: one set of each back to back, then rest. */
  superset:   text("superset"),
  /** Form cue, or what to do instead when the machine is taken. */
  note:       text("note"),
  /** The resistance-band version of this exercise, for home days. */
  bandExerciseId: text("band_exercise_id"),
  bandNote:   text("band_note"),
}, (t) => [index("plan_lifts_day_idx").on(t.day)]);

/* ────────────────────────────────────────────────────────────────
   SLEEP. You type when you fell asleep and when you woke up; the
   length is worked out (across midnight too). Each sleep belongs to
   the day you woke up on, so a night and an afternoon nap can both
   sit on the same day.
   ──────────────────────────────────────────────────────────────── */
export const sleepLog = pgTable("sleep_log", {
  id:        text("id").primaryKey(),
  date:      text("date").notNull(),                  // the day you woke up
  startAt:   text("start_at").notNull(),              // "23:40"
  endAt:     text("end_at").notNull(),                // "07:10"
  minutes:   integer("minutes").notNull(),
  kind:      text("kind", { enum: ["night","nap"] }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
}, (t) => [index("sleep_log_date_idx").on(t.date)]);
