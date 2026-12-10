CREATE TABLE `prep_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`prep_id` integer NOT NULL,
	`label` text NOT NULL,
	`amount` real NOT NULL,
	`measure` text NOT NULL,
	`grams_per_cup` real,
	`note` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`prep_id`) REFERENCES `preps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `preps` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`summary` text,
	`ingredient_id` integer,
	`yield_ml` real NOT NULL,
	`method` text NOT NULL,
	`keeps_days` integer,
	`notes` text,
	`source` text,
	`source_url` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`fills_bottle` integer DEFAULT true NOT NULL,
	`made_on` text,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `preps_slug_unique` ON `preps` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `preps_name_unique` ON `preps` (`name`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
