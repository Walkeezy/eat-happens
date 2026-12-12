CREATE TABLE "year_release" (
	"year" integer PRIMARY KEY NOT NULL,
	"released_at" timestamp DEFAULT now() NOT NULL,
	"released_by" text
);
--> statement-breakpoint
ALTER TABLE "year_release" ADD CONSTRAINT "year_release_released_by_user_id_fk" FOREIGN KEY ("released_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;