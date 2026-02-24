CREATE TABLE `bulkEmailJobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject` varchar(500) NOT NULL,
	`body` text NOT NULL,
	`channel` enum('email','whatsapp','both') NOT NULL DEFAULT 'email',
	`templateId` int,
	`recipientCount` int NOT NULL DEFAULT 0,
	`sentCount` int NOT NULL DEFAULT 0,
	`status` enum('draft','sending','completed','failed') NOT NULL DEFAULT 'draft',
	`sentBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `bulkEmailJobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bulkEmailRecipients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` int NOT NULL,
	`parentId` int NOT NULL,
	`status` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`sentAt` timestamp,
	CONSTRAINT `bulkEmailRecipients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messageTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`channel` enum('email','whatsapp') NOT NULL,
	`language` enum('en','es','both') NOT NULL DEFAULT 'en',
	`subject` varchar(500),
	`body` text NOT NULL,
	`variables` json DEFAULT ('[]'),
	`isDefault` boolean NOT NULL DEFAULT false,
	`category` enum('reminder','receipt','thank_you','bulk','general') NOT NULL DEFAULT 'general',
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `messageTemplates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `paymentReminders` MODIFY COLUMN `status` enum('pending','sent','failed','skipped','paused') NOT NULL DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `paymentReminders` ADD `pausedAt` timestamp;--> statement-breakpoint
ALTER TABLE `paymentReminders` ADD `pauseReason` text;--> statement-breakpoint
ALTER TABLE `paymentReminders` ADD `pausedBy` int;--> statement-breakpoint
ALTER TABLE `bulkEmailJobs` ADD CONSTRAINT `bulkEmailJobs_templateId_messageTemplates_id_fk` FOREIGN KEY (`templateId`) REFERENCES `messageTemplates`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bulkEmailJobs` ADD CONSTRAINT `bulkEmailJobs_sentBy_users_id_fk` FOREIGN KEY (`sentBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bulkEmailRecipients` ADD CONSTRAINT `bulkEmailRecipients_jobId_bulkEmailJobs_id_fk` FOREIGN KEY (`jobId`) REFERENCES `bulkEmailJobs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bulkEmailRecipients` ADD CONSTRAINT `bulkEmailRecipients_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `messageTemplates` ADD CONSTRAINT `messageTemplates_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `paymentReminders` ADD CONSTRAINT `paymentReminders_pausedBy_users_id_fk` FOREIGN KEY (`pausedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;