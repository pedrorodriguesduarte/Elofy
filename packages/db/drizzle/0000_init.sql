CREATE TABLE "data_freshness" (
	"key" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "league_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"puuid" text NOT NULL,
	"platform" text NOT NULL,
	"queue_type" text NOT NULL,
	"tier" text NOT NULL,
	"division" text,
	"league_points" integer NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "match_bans" (
	"match_id" text NOT NULL,
	"team_id" smallint NOT NULL,
	"pick_turn" smallint NOT NULL,
	"champion_id" integer NOT NULL,
	CONSTRAINT "match_bans_match_id_team_id_pick_turn_pk" PRIMARY KEY("match_id","team_id","pick_turn")
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"match_id" text PRIMARY KEY NOT NULL,
	"platform" text NOT NULL,
	"queue_id" integer NOT NULL,
	"game_version" text NOT NULL,
	"patch" text NOT NULL,
	"tier" text NOT NULL,
	"game_started_at" timestamp with time zone NOT NULL,
	"duration_sec" integer NOT NULL,
	"is_remake" boolean NOT NULL,
	"has_timeline" boolean DEFAULT false NOT NULL,
	"ingested_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"match_id" text NOT NULL,
	"participant_id" smallint NOT NULL,
	"puuid" text NOT NULL,
	"team_id" smallint NOT NULL,
	"champion_id" integer NOT NULL,
	"role" text,
	"win" boolean NOT NULL,
	"kills" smallint NOT NULL,
	"deaths" smallint NOT NULL,
	"assists" smallint NOT NULL,
	"cs" integer NOT NULL,
	"vision_score" real NOT NULL,
	"gold_earned" integer NOT NULL,
	"damage_to_champions" integer NOT NULL,
	"items" integer[] NOT NULL,
	"trinket" integer,
	"spells" integer[] NOT NULL,
	"primary_style" integer,
	"sub_style" integer,
	"keystone" integer,
	"perks" integer[] NOT NULL,
	"stat_perks" integer[] NOT NULL,
	"skill_order" text,
	"start_items" integer[],
	"build_order" integer[],
	CONSTRAINT "participants_match_id_participant_id_pk" PRIMARY KEY("match_id","participant_id")
);
--> statement-breakpoint
CREATE TABLE "players" (
	"puuid" text PRIMARY KEY NOT NULL,
	"platform" text NOT NULL,
	"game_name" text,
	"tag_line" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "champions" (
	"version" text NOT NULL,
	"locale" text NOT NULL,
	"champion_id" integer NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"title" text,
	"tags" text[] NOT NULL,
	"image_full" text NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "champions_version_locale_champion_id_pk" PRIMARY KEY("version","locale","champion_id")
);
--> statement-breakpoint
CREATE TABLE "build_option_stats" (
	"patch" text NOT NULL,
	"platform" text NOT NULL,
	"queue_id" integer NOT NULL,
	"tier" text NOT NULL,
	"role" text NOT NULL,
	"champion_id" integer NOT NULL,
	"kind" text NOT NULL,
	"option_key" text NOT NULL,
	"games" integer NOT NULL,
	"wins" integer NOT NULL,
	"win_rate" real NOT NULL,
	"win_rate_low" real NOT NULL,
	"win_rate_high" real NOT NULL,
	"seal" text NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	"pick_rate" real NOT NULL,
	CONSTRAINT "build_option_stats_patch_platform_queue_id_tier_role_champion_id_kind_option_key_pk" PRIMARY KEY("patch","platform","queue_id","tier","role","champion_id","kind","option_key")
);
--> statement-breakpoint
CREATE TABLE "champion_stats" (
	"patch" text NOT NULL,
	"platform" text NOT NULL,
	"queue_id" integer NOT NULL,
	"tier" text NOT NULL,
	"role" text NOT NULL,
	"champion_id" integer NOT NULL,
	"games" integer NOT NULL,
	"wins" integer NOT NULL,
	"win_rate" real NOT NULL,
	"win_rate_low" real NOT NULL,
	"win_rate_high" real NOT NULL,
	"seal" text NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	"bans" integer NOT NULL,
	"total_matches" integer NOT NULL,
	"pick_rate" real NOT NULL,
	"ban_rate" real NOT NULL,
	CONSTRAINT "champion_stats_patch_platform_queue_id_tier_role_champion_id_pk" PRIMARY KEY("patch","platform","queue_id","tier","role","champion_id")
);
--> statement-breakpoint
CREATE TABLE "matchup_stats" (
	"patch" text NOT NULL,
	"platform" text NOT NULL,
	"queue_id" integer NOT NULL,
	"tier" text NOT NULL,
	"role" text NOT NULL,
	"champion_id" integer NOT NULL,
	"opponent_champion_id" integer NOT NULL,
	"games" integer NOT NULL,
	"wins" integer NOT NULL,
	"win_rate" real NOT NULL,
	"win_rate_low" real NOT NULL,
	"win_rate_high" real NOT NULL,
	"seal" text NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "matchup_stats_patch_platform_queue_id_tier_role_champion_id_opponent_champion_id_pk" PRIMARY KEY("patch","platform","queue_id","tier","role","champion_id","opponent_champion_id")
);
--> statement-breakpoint
ALTER TABLE "match_bans" ADD CONSTRAINT "match_bans_match_id_matches_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("match_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participants" ADD CONSTRAINT "participants_match_id_matches_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("match_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "league_snapshots_puuid_idx" ON "league_snapshots" USING btree ("puuid","captured_at");--> statement-breakpoint
CREATE INDEX "matches_partition_idx" ON "matches" USING btree ("patch","platform","queue_id","tier");--> statement-breakpoint
CREATE INDEX "participants_puuid_idx" ON "participants" USING btree ("puuid");--> statement-breakpoint
CREATE INDEX "participants_champion_idx" ON "participants" USING btree ("champion_id","role");