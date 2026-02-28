CREATE TABLE "short_urls" (
	"id" serial PRIMARY KEY NOT NULL,
	"alias" varchar(6) NOT NULL,
	"original_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "short_urls_alias_unique" UNIQUE("alias")
);
--> statement-breakpoint
CREATE TABLE "url_clicks" (
	"id" serial PRIMARY KEY NOT NULL,
	"short_url_id" integer NOT NULL,
	"clicked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "url_clicks" ADD CONSTRAINT "url_clicks_short_url_id_short_urls_id_fk" FOREIGN KEY ("short_url_id") REFERENCES "public"."short_urls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "short_urls_alias_idx" ON "short_urls" USING btree ("alias");--> statement-breakpoint
CREATE INDEX "short_urls_created_at_idx" ON "short_urls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "url_clicks_short_url_id_idx" ON "url_clicks" USING btree ("short_url_id");--> statement-breakpoint
CREATE INDEX "url_clicks_clicked_at_idx" ON "url_clicks" USING btree ("clicked_at");