ALTER TYPE "public"."sprint_status" ADD VALUE 'abandoned';--> statement-breakpoint
ALTER TABLE "sprint_items" ADD COLUMN "question_snapshot" jsonb;