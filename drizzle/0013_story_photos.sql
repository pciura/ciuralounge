CREATE TABLE `story_photos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`photo` text NOT NULL,
	`stage` text DEFAULT 'finished' NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
