CREATE TABLE "pro_player_games" (
	"id" text PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"player" text NOT NULL,
	"champion" text NOT NULL,
	"champion_key" text NOT NULL,
	"role" text NOT NULL,
	"team" text NOT NULL,
	"opponent_team" text,
	"opponent_champion" text,
	"kills" integer NOT NULL,
	"deaths" integer NOT NULL,
	"assists" integer NOT NULL,
	"win" boolean,
	"items" text NOT NULL,
	"trinket" text,
	"keystone" text,
	"played_at" timestamp with time zone NOT NULL,
	"length_seconds" integer,
	"league" text,
	"tournament" text NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "pro_player_games_champion_idx" ON "pro_player_games" USING btree ("champion_key","played_at");--> statement-breakpoint
CREATE INDEX "pro_player_games_role_idx" ON "pro_player_games" USING btree ("role","played_at");