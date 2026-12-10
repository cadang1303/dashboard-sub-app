CREATE TEMP TABLE __myrenewals_warranty_currency_preflight (
	`purchase_price_minor` integer,
	`currency` text
);
--> statement-breakpoint
CREATE TEMP TRIGGER __myrenewals_warranty_currency_preflight_trigger
BEFORE INSERT ON __myrenewals_warranty_currency_preflight
WHEN NEW.`purchase_price_minor` IS NOT NULL AND NEW.`currency` IS NULL
BEGIN
	SELECT RAISE(ABORT, 'Migration 0003 blocked: a warranty has purchase_price_minor without currency. Review and explicitly resolve affected records before retrying; no rows were changed.');
END;
--> statement-breakpoint
INSERT INTO temp.__myrenewals_warranty_currency_preflight(`purchase_price_minor`, `currency`)
SELECT `purchase_price_minor`, `currency` FROM `warranties`
WHERE `purchase_price_minor` IS NOT NULL AND `currency` IS NULL;
--> statement-breakpoint
DROP TABLE temp.__myrenewals_warranty_currency_preflight;
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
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
	CONSTRAINT "warranties_price_currency_required" CHECK("__new_warranties"."purchase_price_minor" IS NULL OR "__new_warranties"."currency" IS NOT NULL),
	CONSTRAINT "warranties_date_order" CHECK("__new_warranties"."warranty_ends_at" >= "__new_warranties"."purchase_date")
);
--> statement-breakpoint
INSERT INTO `__new_warranties`("id", "user_id", "name", "brand", "model", "category", "purchase_date", "warranty_ends_at", "timezone", "deleted_at", "purchase_price_minor", "currency", "seller", "serial_number", "notes", "created_at", "updated_at") SELECT "id", "user_id", "name", "brand", "model", "category", "purchase_date", "warranty_ends_at", "timezone", "deleted_at", "purchase_price_minor", "currency", "seller", "serial_number", "notes", "created_at", "updated_at" FROM `warranties`;--> statement-breakpoint
DROP TABLE `warranties`;--> statement-breakpoint
ALTER TABLE `__new_warranties` RENAME TO `warranties`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `warranties_user_expiration_idx` ON `warranties` (`user_id`,`warranty_ends_at`);
