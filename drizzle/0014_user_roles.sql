ALTER TABLE `users` ADD `role` text DEFAULT 'guest' NOT NULL;--> statement-breakpoint
UPDATE `users` SET `role` = 'bartender' WHERE `name` = 'Paul';
