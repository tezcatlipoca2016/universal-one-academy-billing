CREATE TABLE `feeCategories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`nameEs` varchar(100),
	`type` enum('tuition','books','digital_inscription','physical_inscription','damaged_property','misc') NOT NULL,
	`defaultAmount` decimal(10,2),
	`description` text,
	`descriptionEs` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feeCategories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invoiceLineItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceId` int NOT NULL,
	`feeCategoryId` int,
	`description` varchar(255) NOT NULL,
	`descriptionEs` varchar(255),
	`quantity` int NOT NULL DEFAULT 1,
	`unitPrice` decimal(10,2) NOT NULL,
	`totalPrice` decimal(10,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invoiceLineItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceNumber` varchar(30) NOT NULL,
	`parentId` int NOT NULL,
	`studentId` int,
	`totalAmount` decimal(10,2) NOT NULL,
	`paidAmount` decimal(10,2) NOT NULL DEFAULT '0',
	`dueDate` timestamp NOT NULL,
	`issuedDate` timestamp NOT NULL DEFAULT (now()),
	`status` enum('draft','pending','partial','paid','overdue','escalated','cancelled') NOT NULL DEFAULT 'pending',
	`periodLabel` varchar(50),
	`notes` text,
	`stripePaymentIntentId` varchar(100),
	`stripeSessionId` varchar(100),
	`receiptUrl` text,
	`receiptKey` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`),
	CONSTRAINT `invoices_invoiceNumber_unique` UNIQUE(`invoiceNumber`)
);
--> statement-breakpoint
CREATE TABLE `parentNotes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parentId` int NOT NULL,
	`invoiceId` int,
	`content` text NOT NULL,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `parentNotes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `parents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`firstName` varchar(100) NOT NULL,
	`lastName` varchar(100) NOT NULL,
	`email` varchar(320),
	`phone` varchar(30),
	`whatsappNumber` varchar(30),
	`preferredLanguage` enum('en','es') NOT NULL DEFAULT 'en',
	`preferredContact` enum('email','whatsapp','both') NOT NULL DEFAULT 'both',
	`paypalEmail` varchar(320),
	`cashAppTag` varchar(100),
	`dollaTag` varchar(100),
	`bankName` varchar(100),
	`bankAccountLast4` varchar(10),
	`bankRoutingNumber` varchar(20),
	`accountStatus` enum('active','overdue','suspended','online_only') NOT NULL DEFAULT 'active',
	`address` text,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `parents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `paymentReminders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceId` int NOT NULL,
	`parentId` int NOT NULL,
	`type` enum('seven_days_before','due_today','three_days_late','six_days_late','nine_days_late','twelve_days_late','fifteen_days_late','eighteen_days_late','twenty_one_days_late','twenty_four_days_late','twenty_seven_days_late','thirty_days_late_escalation') NOT NULL,
	`channel` enum('email','whatsapp','both') NOT NULL DEFAULT 'both',
	`scheduledAt` timestamp NOT NULL,
	`sentAt` timestamp,
	`status` enum('pending','sent','failed','skipped') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `paymentReminders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceId` int NOT NULL,
	`parentId` int NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`method` enum('stripe','paypal','cash_app','dolla','bank_transfer','cash','other') NOT NULL,
	`transactionReference` varchar(255),
	`paidAt` timestamp NOT NULL DEFAULT (now()),
	`notes` text,
	`receiptUrl` text,
	`receiptKey` varchar(255),
	`recordedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `statusHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entityType` enum('invoice','parent','student') NOT NULL,
	`entityId` int NOT NULL,
	`fromStatus` varchar(50),
	`toStatus` varchar(50) NOT NULL,
	`reason` text,
	`changedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `statusHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `students` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parentId` int NOT NULL,
	`firstName` varchar(100) NOT NULL,
	`lastName` varchar(100) NOT NULL,
	`grade` varchar(20),
	`enrollmentDate` timestamp,
	`status` enum('active','inactive','online_only','suspended') NOT NULL DEFAULT 'active',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `students_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `thankYouLetters` (
	`id` int AUTO_INCREMENT NOT NULL,
	`paymentId` int NOT NULL,
	`parentId` int NOT NULL,
	`language` enum('en','es') NOT NULL DEFAULT 'en',
	`content` text NOT NULL,
	`sentAt` timestamp,
	`sentVia` enum('email','whatsapp','both'),
	`documentUrl` text,
	`documentKey` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `thankYouLetters_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `invoiceLineItems` ADD CONSTRAINT `invoiceLineItems_invoiceId_invoices_id_fk` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invoiceLineItems` ADD CONSTRAINT `invoiceLineItems_feeCategoryId_feeCategories_id_fk` FOREIGN KEY (`feeCategoryId`) REFERENCES `feeCategories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_studentId_students_id_fk` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `parentNotes` ADD CONSTRAINT `parentNotes_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `parentNotes` ADD CONSTRAINT `parentNotes_invoiceId_invoices_id_fk` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `parentNotes` ADD CONSTRAINT `parentNotes_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `paymentReminders` ADD CONSTRAINT `paymentReminders_invoiceId_invoices_id_fk` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `paymentReminders` ADD CONSTRAINT `paymentReminders_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_invoiceId_invoices_id_fk` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_recordedBy_users_id_fk` FOREIGN KEY (`recordedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `statusHistory` ADD CONSTRAINT `statusHistory_changedBy_users_id_fk` FOREIGN KEY (`changedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `students` ADD CONSTRAINT `students_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `thankYouLetters` ADD CONSTRAINT `thankYouLetters_paymentId_payments_id_fk` FOREIGN KEY (`paymentId`) REFERENCES `payments`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `thankYouLetters` ADD CONSTRAINT `thankYouLetters_parentId_parents_id_fk` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE no action ON UPDATE no action;