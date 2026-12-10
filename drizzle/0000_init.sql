CREATE TABLE `subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`provider` text,
	`category` text DEFAULT 'OTHER' NOT NULL,
	`amount_minor` integer NOT NULL,
	`currency` text DEFAULT 'VND' NOT NULL,
	`billing_cycle` text NOT NULL,
	`started_at` text,
	`next_billing_date` text NOT NULL,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`reminder_days` integer DEFAULT 3 NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "subscriptions_amount_nonnegative" CHECK("subscriptions"."amount_minor" >= 0),
	CONSTRAINT "subscriptions_currency_length" CHECK(length("subscriptions"."currency") = 3),
	CONSTRAINT "subscriptions_reminder_days_range" CHECK("subscriptions"."reminder_days" >= 0 AND "subscriptions"."reminder_days" <= 60)
);
--> statement-breakpoint
CREATE INDEX `subscriptions_user_status_idx` ON `subscriptions` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `subscriptions_user_next_billing_idx` ON `subscriptions` (`user_id`,`next_billing_date`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `warranties` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`brand` text,
	`model` text,
	`category` text DEFAULT 'OTHER' NOT NULL,
	`purchase_date` text NOT NULL,
	`warranty_ends_at` text NOT NULL,
	`purchase_price_minor` integer,
	`currency` text DEFAULT 'VND' NOT NULL,
	`seller` text,
	`serial_number` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "warranties_purchase_price_nonnegative" CHECK("warranties"."purchase_price_minor" IS NULL OR "warranties"."purchase_price_minor" >= 0),
	CONSTRAINT "warranties_currency_length" CHECK(length("warranties"."currency") = 3),
	CONSTRAINT "warranties_date_order" CHECK("warranties"."warranty_ends_at" >= "warranties"."purchase_date")
);
--> statement-breakpoint
CREATE INDEX `warranties_user_expiration_idx` ON `warranties` (`user_id`,`warranty_ends_at`);