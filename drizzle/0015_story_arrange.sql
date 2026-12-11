ALTER TABLE `story_photos` ADD `sort_order` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `story_photos` ADD `framing` text;--> statement-breakpoint
UPDATE `story_photos` SET `sort_order` = (CASE WHEN `stage` = 'progress' THEN 0 ELSE 1000 END) + `id`;
