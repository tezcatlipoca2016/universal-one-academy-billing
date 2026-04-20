CREATE TABLE `studentOffers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`parentId` int NOT NULL,
	`termName` varchar(100) NOT NULL,
	`tuitionAmount` decimal(10,2) NOT NULL,
	`discountPercent` decimal(5,2) NOT NULL DEFAULT '0',
	`notes` text,
	`status` enum('pending','accepted','declined','converted') NOT NULL DEFAULT 'pending',
	`createdBy` int,
	`createdByName` varchar(255),
	`convertedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `studentOffers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `studentOffers` ADD CONSTRAINT `studentOffers_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studentOffers` ADD CONSTRAINT `studentOffers_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studentOffers` ADD CONSTRAINT `studentOffers_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;