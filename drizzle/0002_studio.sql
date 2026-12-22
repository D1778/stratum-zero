CREATE TABLE "code_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"problem" text NOT NULL,
	"language" text NOT NULL,
	"source" text NOT NULL,
	"verdict" text NOT NULL,
	"passed" integer NOT NULL,
	"total" integer NOT NULL,
	"ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "studio_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"topic" text NOT NULL,
	"body" text NOT NULL,
	"parent" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "battle_rooms" (
	"code" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"opponent" text,
	"mode" text NOT NULL,
	"level" smallint NOT NULL,
	"tasks" jsonb NOT NULL,
	"host_answers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"guest_answers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"host_score" integer DEFAULT 0 NOT NULL,
	"guest_score" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "studio_work" (
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"slug" text NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "studio_work_user_id_kind_slug_pk" PRIMARY KEY("user_id","kind","slug")
);
--> statement-breakpoint
ALTER TABLE "code_attempts" ADD CONSTRAINT "code_attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studio_posts" ADD CONSTRAINT "studio_posts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studio_posts" ADD CONSTRAINT "studio_posts_parent_studio_posts_id_fk" FOREIGN KEY ("parent") REFERENCES "public"."studio_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battle_rooms" ADD CONSTRAINT "battle_rooms_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battle_rooms" ADD CONSTRAINT "battle_rooms_opponent_user_id_fk" FOREIGN KEY ("opponent") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studio_work" ADD CONSTRAINT "studio_work_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempt_history" ON "code_attempts" USING btree ("user_id","problem","created_at");--> statement-breakpoint
CREATE INDEX "topic_feed" ON "studio_posts" USING btree ("topic","created_at");--> statement-breakpoint
CREATE INDEX "room_lobby" ON "battle_rooms" USING btree ("mode","level","created_at");--> statement-breakpoint
CREATE INDEX "studio_by_task" ON "studio_work" USING btree ("kind","slug","created_at");