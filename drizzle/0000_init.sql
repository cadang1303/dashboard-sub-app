CREATE TABLE "audit_events" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"actor_user_id" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"before_json" text,
	"after_json" text,
	"occurred_at" timestamp with time zone NOT NULL,
	"seq" bigint GENERATED ALWAYS AS IDENTITY (sequence name "audit_events_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1)
);
--> statement-breakpoint
CREATE TABLE "auth_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "auth_tokens_type" CHECK ("auth_tokens"."type" IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET'))
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"amount_minor" bigint NOT NULL,
	"currency" text NOT NULL,
	"spent_at" text NOT NULL,
	"timezone" text,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "expenses_amount_positive" CHECK ("expenses"."amount_minor" > 0),
	CONSTRAINT "expenses_currency_length" CHECK (length("expenses"."currency") = 3),
	CONSTRAINT "expenses_spent_at_format" CHECK ("expenses"."spent_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "fx_rates" (
	"id" text PRIMARY KEY NOT NULL,
	"base_currency" text NOT NULL,
	"quote_currency" text NOT NULL,
	"rate" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "fx_rates_base_currency_length" CHECK (length("fx_rates"."base_currency") = 3),
	CONSTRAINT "fx_rates_quote_currency_length" CHECK (length("fx_rates"."quote_currency") = 3)
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"provider" text,
	"category" text,
	"amount_minor" bigint NOT NULL,
	"currency" text DEFAULT 'VND' NOT NULL,
	"billing_cycle" text NOT NULL,
	"started_at" text,
	"next_billing_date" text NOT NULL,
	"timezone" text,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"deleted_at" timestamp with time zone,
	"reminder_days" integer DEFAULT 7 NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "subscriptions_amount_positive" CHECK ("subscriptions"."amount_minor" > 0),
	CONSTRAINT "subscriptions_currency_length" CHECK (length("subscriptions"."currency") = 3),
	CONSTRAINT "subscriptions_billing_cycle" CHECK ("subscriptions"."billing_cycle" IN ('MONTHLY', 'YEARLY')),
	CONSTRAINT "subscriptions_status" CHECK ("subscriptions"."status" IN ('ACTIVE', 'PAUSED', 'CANCELLED')),
	CONSTRAINT "subscriptions_reminder_days_range" CHECK ("subscriptions"."reminder_days" >= 0 AND "subscriptions"."reminder_days" <= 90),
	CONSTRAINT "subscriptions_next_billing_date_format" CHECK ("subscriptions"."next_billing_date" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$'),
	CONSTRAINT "subscriptions_started_at_format" CHECK ("subscriptions"."started_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"timezone" text DEFAULT 'Asia/Ho_Chi_Minh' NOT NULL,
	"default_currency" text DEFAULT 'VND' NOT NULL,
	"monthly_cap_minor" bigint,
	"email_verified_at" timestamp with time zone,
	"session_version" integer DEFAULT 0 NOT NULL,
	"exists_notice_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "users_monthly_cap_positive" CHECK ("users"."monthly_cap_minor" IS NULL OR "users"."monthly_cap_minor" > 0)
);
--> statement-breakpoint
CREATE TABLE "warranties" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"brand" text,
	"model" text,
	"category" text NOT NULL,
	"purchase_date" text NOT NULL,
	"warranty_ends_at" text NOT NULL,
	"timezone" text,
	"deleted_at" timestamp with time zone,
	"purchase_price_minor" bigint,
	"currency" text,
	"seller" text,
	"serial_number" text,
	"notes" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "warranties_purchase_price_nonnegative" CHECK ("warranties"."purchase_price_minor" IS NULL OR "warranties"."purchase_price_minor" >= 0),
	CONSTRAINT "warranties_currency_length" CHECK ("warranties"."currency" IS NULL OR length("warranties"."currency") = 3),
	CONSTRAINT "warranties_price_currency_required" CHECK ("warranties"."purchase_price_minor" IS NULL OR "warranties"."currency" IS NOT NULL),
	CONSTRAINT "warranties_date_order" CHECK ("warranties"."warranty_ends_at" >= "warranties"."purchase_date"),
	CONSTRAINT "warranties_purchase_date_format" CHECK ("warranties"."purchase_date" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$'),
	CONSTRAINT "warranties_ends_at_format" CHECK ("warranties"."warranty_ends_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$')
);
--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_user_entity_time_idx" ON "audit_events" USING btree ("user_id","entity_type","entity_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_tokens_hash_unique" ON "auth_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "auth_tokens_user_type_expiry_idx" ON "auth_tokens" USING btree ("user_id","type","expires_at");--> statement-breakpoint
CREATE INDEX "expenses_user_spent_idx" ON "expenses" USING btree ("user_id","spent_at");--> statement-breakpoint
CREATE UNIQUE INDEX "fx_rates_pair_unique" ON "fx_rates" USING btree ("base_currency","quote_currency");--> statement-breakpoint
CREATE INDEX "subscriptions_user_status_due_idx" ON "subscriptions" USING btree ("user_id","status","next_billing_date");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "warranties_user_expiration_idx" ON "warranties" USING btree ("user_id","warranty_ends_at");