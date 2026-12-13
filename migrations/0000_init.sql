CREATE TABLE "body_log" (
	"date" text PRIMARY KEY NOT NULL,
	"weight_kg" double precision,
	"waist_in" double precision,
	"neck_in" double precision,
	"steps" integer,
	"bodyfat_pct" double precision,
	"water_ml" integer DEFAULT 0 NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "exercise_log" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"exercise_id" text NOT NULL,
	"set_no" integer NOT NULL,
	"reps" integer NOT NULL,
	"load_kg" double precision DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"lib_category" text,
	"met" double precision NOT NULL,
	"uses_acsm" boolean DEFAULT false NOT NULL,
	"equipment" text,
	"force" text,
	"mechanic" text,
	"level" text,
	"primary_muscles" text,
	"secondary_muscles" text,
	"instructions" text,
	"image_start" text,
	"image_end" text
);
--> statement-breakpoint
CREATE TABLE "food_log" (
	"id" text PRIMARY KEY NOT NULL,
	"date" text NOT NULL,
	"meal" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"label" text NOT NULL,
	"portion_id" text,
	"qty" double precision DEFAULT 1 NOT NULL,
	"grams" double precision NOT NULL,
	"kcal" double precision NOT NULL,
	"protein" double precision NOT NULL,
	"carbs" double precision NOT NULL,
	"fat" double precision NOT NULL,
	"fiber" double precision DEFAULT 0 NOT NULL,
	"sugar" double precision DEFAULT 0 NOT NULL,
	"sodium" double precision DEFAULT 0 NOT NULL,
	"confidence" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingredients" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_mr" text,
	"group" text NOT NULL,
	"source" text NOT NULL,
	"kcal" double precision NOT NULL,
	"protein" double precision NOT NULL,
	"carbs" double precision NOT NULL,
	"fat" double precision NOT NULL,
	"fiber" double precision DEFAULT 0 NOT NULL,
	"sat_fat" double precision DEFAULT 0 NOT NULL,
	"sugar" double precision DEFAULT 0 NOT NULL,
	"sodium" double precision DEFAULT 0 NOT NULL,
	"is_liquid" boolean DEFAULT false NOT NULL,
	"density" double precision DEFAULT 1 NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "portions" (
	"id" text PRIMARY KEY NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"label" text NOT NULL,
	"grams" double precision NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"error_band" double precision DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"id" integer PRIMARY KEY NOT NULL,
	"height_cm" double precision NOT NULL,
	"age" integer NOT NULL,
	"sex" text NOT NULL,
	"target_kcal" double precision NOT NULL,
	"target_protein" double precision NOT NULL,
	"target_carbs" double precision NOT NULL,
	"target_fat" double precision NOT NULL,
	"target_bf_pct" double precision NOT NULL,
	"steps_baseline" integer NOT NULL,
	"target_deficit" double precision DEFAULT 450 NOT NULL,
	"auto_adjust" boolean DEFAULT true NOT NULL,
	"target_set_at" timestamp with time zone,
	"target_prev_kcal" double precision
);
--> statement-breakpoint
CREATE TABLE "recipe_items" (
	"id" text PRIMARY KEY NOT NULL,
	"recipe_id" text NOT NULL,
	"ingredient_id" text NOT NULL,
	"raw_g" double precision NOT NULL,
	"scales_with_batch" boolean DEFAULT true NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "recipes" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_mr" text,
	"meal_types" text NOT NULL,
	"cooked_weight_g" double precision NOT NULL,
	"cooked_weighed" boolean DEFAULT false NOT NULL,
	"yield_factor" double precision,
	"serves_pieces" integer,
	"cooking_method" text NOT NULL,
	"confidence" text NOT NULL,
	"log_as" text DEFAULT 'weight' NOT NULL,
	"notes" text,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tdee_estimates" (
	"week_start" text PRIMARY KEY NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	"window_start" text NOT NULL,
	"window_end" text NOT NULL,
	"window_days" integer NOT NULL,
	"logged_days" integer NOT NULL,
	"weigh_ins" integer NOT NULL,
	"mean_intake" double precision NOT NULL,
	"slope_kg_week" double precision NOT NULL,
	"adaptive_tdee" double precision NOT NULL,
	"band_kcal" double precision NOT NULL,
	"modelled_tdee" double precision NOT NULL,
	"status" text NOT NULL,
	"suggested_kcal" double precision,
	"applied" boolean DEFAULT false NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "workout_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"date" text NOT NULL,
	"kind" text NOT NULL,
	"minutes" double precision NOT NULL,
	"intensity_met" double precision NOT NULL,
	"speed_kmh" double precision,
	"grade_pct" double precision,
	"kcal_net" double precision NOT NULL,
	"kcal_gross" double precision,
	"met_derived" boolean DEFAULT false NOT NULL,
	"notes" text
);
--> statement-breakpoint
ALTER TABLE "exercise_log" ADD CONSTRAINT "exercise_log_session_id_workout_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_items" ADD CONSTRAINT "recipe_items_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_items" ADD CONSTRAINT "recipe_items_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_log_session_idx" ON "exercise_log" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "exercises_name_idx" ON "exercises" USING btree ("name");--> statement-breakpoint
CREATE INDEX "exercises_category_idx" ON "exercises" USING btree ("category");--> statement-breakpoint
CREATE INDEX "food_log_date_idx" ON "food_log" USING btree ("date");--> statement-breakpoint
CREATE INDEX "food_log_target_idx" ON "food_log" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "portions_target_idx" ON "portions" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "recipe_items_recipe_idx" ON "recipe_items" USING btree ("recipe_id");--> statement-breakpoint
CREATE INDEX "sessions_date_idx" ON "workout_sessions" USING btree ("date");