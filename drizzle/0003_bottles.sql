CREATE TABLE `bottles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ingredient_id` integer NOT NULL,
	`brand` text,
	`photo` text,
	`low` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
-- Move each ingredient's brand and photo into its own bottle row.
INSERT INTO `bottles` (`ingredient_id`, `brand`, `photo`, `low`)
SELECT `id`, `brand`, `photo`, `low` FROM `ingredients`
WHERE `brand` IS NOT NULL OR `photo` IS NOT NULL;
