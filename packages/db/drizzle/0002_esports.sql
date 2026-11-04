CREATE TABLE "esports_matches" (
	"id" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"league" text NOT NULL,
	"tournament" text NOT NULL,
	"stage" text,
	"team1" text NOT NULL,
	"team2" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"best_of" smallint,
	"team1_score" integer,
	"team2_score" integer,
	"winner" smallint,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "esports_matches_starts_idx" ON "esports_matches" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "esports_matches_league_idx" ON "esports_matches" USING btree ("league","starts_at");