CREATE TEMP TABLE __myrenewals_subscription_enum_preflight (
	`kind` text NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TEMP TRIGGER __myrenewals_subscription_enum_preflight_trigger
BEFORE INSERT ON __myrenewals_subscription_enum_preflight
WHEN (
	NEW.`kind` = 'billing_cycle'
	AND NEW.`value` NOT IN ('MONTHLY', 'YEARLY')
) OR (
	NEW.`kind` = 'status'
	AND NEW.`value` NOT IN ('ACTIVE', 'PAUSED', 'CANCELLED')
)
BEGIN
	SELECT RAISE(ABORT, 'Migration 0001 blocked: legacy subscription billing_cycle/status values are outside the approved values (MONTHLY/YEARLY and ACTIVE/PAUSED/CANCELLED). Review and explicitly resolve affected records before retrying; no rows were changed.');
END;
--> statement-breakpoint
INSERT INTO temp.__myrenewals_subscription_enum_preflight(`kind`, `value`)
SELECT 'billing_cycle', `billing_cycle` FROM `subscriptions`
WHERE `billing_cycle` NOT IN ('MONTHLY', 'YEARLY');
--> statement-breakpoint
INSERT INTO temp.__myrenewals_subscription_enum_preflight(`kind`, `value`)
SELECT 'status', `status` FROM `subscriptions`
WHERE `status` NOT IN ('ACTIVE', 'PAUSED', 'CANCELLED');
--> statement-breakpoint
DROP TABLE temp.__myrenewals_subscription_enum_preflight;
--> statement-breakpoint
CREATE TEMP TABLE __myrenewals_email_preflight (
	`email` text NOT NULL PRIMARY KEY
);
--> statement-breakpoint
CREATE TEMP TRIGGER __myrenewals_email_preflight_trigger
BEFORE INSERT ON __myrenewals_email_preflight
WHEN EXISTS (
	SELECT 1 FROM `users` AS existing
	WHERE existing.`email` = NEW.`email` COLLATE NOCASE
	  AND existing.`email` <> NEW.`email` COLLATE BINARY
)
BEGIN
	SELECT RAISE(ABORT, 'Migration 0001 blocked: users.email contains case-insensitive duplicate values. Resolve duplicate accounts manually before retrying; no accounts were changed.');
END;
--> statement-breakpoint
INSERT INTO temp.__myrenewals_email_preflight(`email`)
SELECT `email` FROM `users`;
--> statement-breakpoint
DROP TABLE temp.__myrenewals_email_preflight;
--> statement-breakpoint
CREATE TABLE `audit_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`actor_user_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`action` text NOT NULL,
	`before_json` text,
	`after_json` text,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `audit_events_user_entity_time_idx` ON `audit_events` (`user_id`,`entity_type`,`entity_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `auth_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`consumed_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "auth_tokens_type" CHECK("auth_tokens"."type" IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_tokens_hash_unique` ON `auth_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `auth_tokens_user_type_expiry_idx` ON `auth_tokens` (`user_id`,`type`,`expires_at`);--> statement-breakpoint
CREATE TABLE `fx_rates` (
	`id` text PRIMARY KEY NOT NULL,
	`base_currency` text NOT NULL,
	`quote_currency` text NOT NULL,
	`rate` text NOT NULL,
	`observed_at` integer NOT NULL,
	CONSTRAINT "fx_rates_base_currency_length" CHECK(length("fx_rates"."base_currency") = 3),
	CONSTRAINT "fx_rates_quote_currency_length" CHECK(length("fx_rates"."quote_currency") = 3)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fx_rates_pair_unique` ON `fx_rates` (`base_currency`,`quote_currency`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`provider` text,
	`category` text,
	`amount_minor` integer NOT NULL,
	`currency` text DEFAULT 'VND' NOT NULL,
	`billing_cycle` text NOT NULL,
	`started_at` text,
	`next_billing_date` text NOT NULL,
	`timezone` text,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`deleted_at` integer,
	`reminder_days` integer DEFAULT 7 NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "subscriptions_amount_nonnegative" CHECK("__new_subscriptions"."amount_minor" >= 0),
	CONSTRAINT "subscriptions_currency_length" CHECK(length("__new_subscriptions"."currency") = 3),
	CONSTRAINT "subscriptions_billing_cycle" CHECK("__new_subscriptions"."billing_cycle" IN ('MONTHLY', 'YEARLY')),
	CONSTRAINT "subscriptions_status" CHECK("__new_subscriptions"."status" IN ('ACTIVE', 'PAUSED', 'CANCELLED')),
	CONSTRAINT "subscriptions_reminder_days_range" CHECK("__new_subscriptions"."reminder_days" >= 0 AND "__new_subscriptions"."reminder_days" <= 90)
);
--> statement-breakpoint
INSERT INTO `__new_subscriptions`("id", "user_id", "name", "provider", "category", "amount_minor", "currency", "billing_cycle", "started_at", "next_billing_date", "status", "reminder_days", "notes", "created_at", "updated_at") SELECT "id", "user_id", "name", "provider", "category", "amount_minor", "currency", "billing_cycle", CASE WHEN length("started_at") = 10 THEN "started_at" || 'T00:00:00' ELSE "started_at" END, CASE WHEN length("next_billing_date") = 10 THEN "next_billing_date" || 'T00:00:00' ELSE "next_billing_date" END, "status", "reminder_days", "notes", "created_at", "updated_at" FROM `subscriptions`;--> statement-breakpoint
DROP TABLE `subscriptions`;--> statement-breakpoint
ALTER TABLE `__new_subscriptions` RENAME TO `subscriptions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `subscriptions_user_status_due_idx` ON `subscriptions` (`user_id`,`status`,`next_billing_date`);--> statement-breakpoint
CREATE TABLE `__new_warranties` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`brand` text,
	`model` text,
	`category` text NOT NULL,
	`purchase_date` text NOT NULL,
	`warranty_ends_at` text NOT NULL,
	`timezone` text,
	`deleted_at` integer,
	`purchase_price_minor` integer,
	`currency` text,
	`seller` text,
	`serial_number` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "warranties_purchase_price_nonnegative" CHECK("__new_warranties"."purchase_price_minor" IS NULL OR "__new_warranties"."purchase_price_minor" >= 0),
	CONSTRAINT "warranties_currency_length" CHECK("__new_warranties"."currency" IS NULL OR length("__new_warranties"."currency") = 3),
	CONSTRAINT "warranties_date_order" CHECK("__new_warranties"."warranty_ends_at" >= "__new_warranties"."purchase_date")
);
--> statement-breakpoint
INSERT INTO `__new_warranties`("id", "user_id", "name", "brand", "model", "category", "purchase_date", "warranty_ends_at", "purchase_price_minor", "currency", "seller", "serial_number", "notes", "created_at", "updated_at") SELECT "id", "user_id", "name", "brand", "model", "category", CASE WHEN length("purchase_date") = 10 THEN "purchase_date" || 'T00:00:00' ELSE "purchase_date" END, CASE WHEN length("warranty_ends_at") = 10 THEN "warranty_ends_at" || 'T00:00:00' ELSE "warranty_ends_at" END, "purchase_price_minor", "currency", "seller", "serial_number", "notes", "created_at", "updated_at" FROM `warranties`;--> statement-breakpoint
DROP TABLE `warranties`;--> statement-breakpoint
ALTER TABLE `__new_warranties` RENAME TO `warranties`;--> statement-breakpoint
CREATE INDEX `warranties_user_expiration_idx` ON `warranties` (`user_id`,`warranty_ends_at`);--> statement-breakpoint
DROP INDEX `users_email_unique`;--> statement-breakpoint
ALTER TABLE `users` ADD `timezone` text DEFAULT 'Asia/Ho_Chi_Minh' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `default_currency` text DEFAULT 'VND' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` ("email" COLLATE NOCASE);
