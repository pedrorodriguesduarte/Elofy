CREATE TABLE "champion_positions" (
	"champion_id" integer PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"positions" text[] NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
