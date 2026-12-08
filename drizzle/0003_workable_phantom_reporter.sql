ALTER TABLE "activity_events" DROP CONSTRAINT "activity_events_action_valid";--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "source" text DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "pdf_storage_path" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "pdf_file_name" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "pdf_source_url" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "pdf_size_bytes" integer;--> statement-breakpoint
ALTER TABLE "activity_events" ADD CONSTRAINT "activity_events_action_valid" CHECK ("activity_events"."action" in ('drafted', 'submitted_for_review', 'changes_requested', 'approved', 'generated', 'uploaded', 'linked'));--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_source_valid" CHECK ("documents"."source" in ('draft', 'upload', 'link'));--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_pdf_present" CHECK ("documents"."source" = 'draft' or ("documents"."pdf_storage_path" is not null and "documents"."pdf_file_name" is not null and "documents"."pdf_size_bytes" is not null));