-- Shorter one-line summaries so they fit next to the "days left" chip on phones.
UPDATE `preps` SET `summary` = 'Tastes like fresh lime juice' WHERE `slug` = 'pseudo-lime-juice' AND `summary` = 'Peels and acids: tastes like fresh lime juice';--> statement-breakpoint
UPDATE `preps` SET `summary` = 'Tastes like fresh lemon juice' WHERE `slug` = 'pseudo-lemon-juice' AND `summary` = 'Peels and acids: tastes like fresh lemon juice';
