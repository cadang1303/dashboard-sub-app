CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`currency` text NOT NULL,
	`spent_at` text NOT NULL,
	`timezone` text,
	`notes` text,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "expenses_amount_positive" CHECK("expenses"."amount_minor" > 0),
	CONSTRAINT "expenses_currency_length" CHECK(length("expenses"."currency") = 3)
);
--> statement-breakpoint
CREATE INDEX `expenses_user_spent_idx` ON `expenses` (`user_id`,`spent_at`);--> statement-breakpoint
ALTER TABLE `users` ADD `monthly_cap_minor` integer;