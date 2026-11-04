ALTER TABLE "champions" ADD COLUMN "info_attack" smallint;--> statement-breakpoint
ALTER TABLE "champions" ADD COLUMN "info_defense" smallint;--> statement-breakpoint
ALTER TABLE "champions" ADD COLUMN "info_magic" smallint;--> statement-breakpoint
ALTER TABLE "static_assets" ADD COLUMN "tags" text[] DEFAULT '{}' NOT NULL;