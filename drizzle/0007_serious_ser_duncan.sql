ALTER TABLE `statusHistory` ADD `eventType` varchar(50) DEFAULT 'status_change';--> statement-breakpoint
ALTER TABLE `statusHistory` ADD `note` varchar(500);