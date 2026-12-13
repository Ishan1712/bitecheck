ALTER TABLE "body_log" ADD COLUMN "hip_in" double precision;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "weight_kg" double precision;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "protein_per_kg" double precision DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "fat_pct" double precision DEFAULT 25 NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "train_days_week" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "session_min" integer DEFAULT 60 NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "cricket_min_week" integer DEFAULT 120 NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "treadmill_min_week" integer DEFAULT 75 NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "set_up_at" timestamp with time zone;