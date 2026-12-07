ALTER TABLE "comments" ADD CONSTRAINT "comments_role_valid" CHECK ("comments"."role" in ('author', 'reviewer'));--> statement-breakpoint
ALTER TABLE "document_status_changes" ADD CONSTRAINT "document_status_changes_from_valid" CHECK ("document_status_changes"."from_status" in ('empty', 'drafted', 'in_review', 'changes_requested', 'approved'));--> statement-breakpoint
ALTER TABLE "document_status_changes" ADD CONSTRAINT "document_status_changes_to_valid" CHECK ("document_status_changes"."to_status" in ('empty', 'drafted', 'in_review', 'changes_requested', 'approved'));--> statement-breakpoint
ALTER TABLE "document_status_changes" ADD CONSTRAINT "document_status_changes_action_valid" CHECK ("document_status_changes"."action" in ('edit', 'submit_for_review', 'approve', 'request_changes'));--> statement-breakpoint
ALTER TABLE "document_status_changes" ADD CONSTRAINT "document_status_changes_role_valid" CHECK ("document_status_changes"."role" in ('author', 'reviewer'));--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_kind_valid" CHECK ("documents"."kind" in ('draft', 'upload', 'library_link'));--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_status_valid" CHECK ("documents"."status" in ('empty', 'drafted', 'in_review', 'changes_requested', 'approved'));--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_target_authority_valid" CHECK ("dossiers"."target_authority" in ('CDSCO'));--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_application_type_valid" CHECK ("dossiers"."application_type" in ('new_drug', 'approved_drug'));--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_format_valid" CHECK ("dossiers"."format" in ('CTD'));