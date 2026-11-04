CREATE TABLE "static_assets" (
	"version" text NOT NULL,
	"locale" text NOT NULL,
	"kind" text NOT NULL,
	"asset_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"image_path" text,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "static_assets_version_locale_kind_asset_id_pk" PRIMARY KEY("version","locale","kind","asset_id")
);
