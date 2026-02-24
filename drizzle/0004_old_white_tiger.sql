CREATE TABLE `scholarshipViolations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`scholarshipId` int NOT NULL,
	`studentId` int NOT NULL,
	`parentId` int NOT NULL,
	`violationType` enum('late_payment','non_payment_inscription','non_payment_books','excessive_tardiness','low_academic_production','behavioral_issue','attendance','other') NOT NULL,
	`severity` enum('minor','moderate','major','critical') NOT NULL DEFAULT 'minor',
	`description` text NOT NULL,
	`occurredAt` timestamp NOT NULL DEFAULT (now()),
	`warningEmailSent` boolean NOT NULL DEFAULT false,
	`warningEmailSentAt` timestamp,
	`warningEmailLanguage` enum('en','es') NOT NULL DEFAULT 'en',
	`warningEmailContent` text,
	`resolvedAt` timestamp,
	`resolvedNotes` text,
	`recordedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scholarshipViolations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `scholarships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`parentId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`tuitionTier` enum('full','discount_10','discount_20','discount_25','discount_50','discount_75','full_scholarship') NOT NULL DEFAULT 'full_scholarship',
	`discountPercent` decimal(5,2) NOT NULL DEFAULT '100',
	`startDate` timestamp NOT NULL,
	`endDate` timestamp,
	`status` enum('active','warning','probation','revoked','expired') NOT NULL DEFAULT 'active',
	`conditions` text,
	`notes` text,
	`grantedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scholarships_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `students` ADD `tuitionTier` enum('full','discount_10','discount_20','discount_25','discount_50','discount_75','full_scholarship') DEFAULT 'full' NOT NULL;--> statement-breakpoint
ALTER TABLE `students` ADD `discountPercent` decimal(5,2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE `students` ADD `monthlyTuitionAmount` decimal(10,2) DEFAULT '15000' NOT NULL;--> statement-breakpoint
ALTER TABLE `students` ADD `isScholarship` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `scholarshipViolations` ADD CONSTRAINT `scholarshipViolations_scholarshipId_scholarships_id_fk` FOREIGN KEY (`scholarshipId`) REFERENCES `scholarships`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scholarshipViolations` ADD CONSTRAINT `scholarshipViolations_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scholarshipViolations` ADD CONSTRAINT `scholarshipViolations_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scholarshipViolations` ADD CONSTRAINT `scholarshipViolations_recordedBy_users_id_fk` FOREIGN KEY (`recordedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scholarships` ADD CONSTRAINT `scholarships_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scholarships` ADD CONSTRAINT `scholarships_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scholarships` ADD CONSTRAINT `scholarships_grantedBy_users_id_fk` FOREIGN KEY (`grantedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;