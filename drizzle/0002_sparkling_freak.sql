CREATE TEMP TABLE __myrenewals_zero_amount_preflight (
	`amount_minor` integer NOT NULL
);
--> statement-breakpoint
CREATE TEMP TRIGGER __myrenewals_zero_amount_preflight_trigger
BEFORE INSERT ON __myrenewals_zero_amount_preflight
BEGIN
	SELECT RAISE(ABORT, 'Migration 0002 blocked: subscriptions with zero amount_minor exist. Review those records manually before retrying; no records were changed or deleted.');
END;
--> statement-breakpoint
INSERT INTO temp.__myrenewals_zero_amount_preflight(`amount_minor`)
SELECT `amount_minor` FROM `subscriptions` WHERE `amount_minor` = 0;
--> statement-breakpoint
DROP TABLE temp.__myrenewals_zero_amount_preflight;
--> statement-breakpoint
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
	CONSTRAINT "subscriptions_amount_positive" CHECK("__new_subscriptions"."amount_minor" > 0),
	CONSTRAINT "subscriptions_currency_length" CHECK(length("__new_subscriptions"."currency") = 3),
	CONSTRAINT "subscriptions_billing_cycle" CHECK("__new_subscriptions"."billing_cycle" IN ('MONTHLY', 'YEARLY')),
	CONSTRAINT "subscriptions_status" CHECK("__new_subscriptions"."status" IN ('ACTIVE', 'PAUSED', 'CANCELLED')),
	CONSTRAINT "subscriptions_reminder_days_range" CHECK("__new_subscriptions"."reminder_days" >= 0 AND "__new_subscriptions"."reminder_days" <= 90)
);
--> statement-breakpoint
INSERT INTO `__new_subscriptions`("id", "user_id", "name", "provider", "category", "amount_minor", "currency", "billing_cycle", "started_at", "next_billing_date", "timezone", "status", "deleted_at", "reminder_days", "notes", "created_at", "updated_at") SELECT "id", "user_id", "name", "provider", "category", "amount_minor", "currency", "billing_cycle", "started_at", "next_billing_date", "timezone", "status", "deleted_at", "reminder_days", "notes", "created_at", "updated_at" FROM `subscriptions`;--> statement-breakpoint
DROP TABLE `subscriptions`;--> statement-breakpoint
ALTER TABLE `__new_subscriptions` RENAME TO `subscriptions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `subscriptions_user_status_due_idx` ON `subscriptions` (`user_id`,`status`,`next_billing_date`);
