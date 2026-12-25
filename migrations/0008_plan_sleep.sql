CREATE TABLE "plan_days" (
	"day" integer PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"minutes" integer,
	"cardio" text,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "plan_lifts" (
	"id" text PRIMARY KEY NOT NULL,
	"day" integer NOT NULL,
	"pos" integer NOT NULL,
	"exercise_id" text NOT NULL,
	"sets" integer NOT NULL,
	"reps_lo" integer NOT NULL,
	"reps_hi" integer NOT NULL,
	"superset" text,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "plan_meals" (
	"id" text PRIMARY KEY NOT NULL,
	"day" integer NOT NULL,
	"meal" text NOT NULL,
	"pos" integer NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"grams" double precision NOT NULL,
	"amount" text
);
--> statement-breakpoint
CREATE TABLE "sleep_log" (
	"id" text PRIMARY KEY NOT NULL,
	"date" text NOT NULL,
	"start_at" text NOT NULL,
	"end_at" text NOT NULL,
	"minutes" integer NOT NULL,
	"kind" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "plan_lifts_day_idx" ON "plan_lifts" USING btree ("day");--> statement-breakpoint
CREATE INDEX "plan_meals_day_idx" ON "plan_meals" USING btree ("day");--> statement-breakpoint
CREATE INDEX "sleep_log_date_idx" ON "sleep_log" USING btree ("date");