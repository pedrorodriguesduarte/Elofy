CREATE TABLE "champion_details" (
	"version" text NOT NULL,
	"locale" text NOT NULL,
	"champion_id" integer NOT NULL,
	"lore" text,
	"abilities" jsonb NOT NULL,
	"skins" jsonb NOT NULL,
	"ally_tips" text[] NOT NULL,
	"enemy_tips" text[] NOT NULL,
	"partype" text,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "champion_details_version_locale_champion_id_pk" PRIMARY KEY("version","locale","champion_id")
);
--> statement-breakpoint
CREATE TABLE "patches" (
	"version" text PRIMARY KEY NOT NULL,
	"patch" text NOT NULL,
	"position" integer NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "static_assets" ADD COLUMN "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;