CREATE TABLE "containers" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"ml" double precision NOT NULL,
	"shape" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
