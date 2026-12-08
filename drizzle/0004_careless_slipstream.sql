ALTER TABLE "dossiers" ADD COLUMN "repeat_keys" jsonb;--> statement-breakpoint
ALTER TABLE "dossiers" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN "plan_key" text;--> statement-breakpoint
ALTER TABLE "sections" ADD CONSTRAINT "sections_plan_key_uq" UNIQUE("dossier_id","plan_key");