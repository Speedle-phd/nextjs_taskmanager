-- Edited by hand: also works where the column was already added by hand.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "oidcSubject" text;--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_oidcSubject_unique";--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_oidcSubject_unique" UNIQUE("oidcSubject");
