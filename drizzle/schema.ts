import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

// ─── Users (Auth) ────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Parents ─────────────────────────────────────────────────────────────────
export const parents = mysqlTable("parents", {
  id: int("id").autoincrement().primaryKey(),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 30 }),
  whatsappNumber: varchar("whatsappNumber", { length: 30 }),
  preferredLanguage: mysqlEnum("preferredLanguage", ["en", "es"]).default("en").notNull(),
  preferredContact: mysqlEnum("preferredContact", ["email", "whatsapp", "both"]).default("both").notNull(),
  // Payment method preferences
  paypalEmail: varchar("paypalEmail", { length: 320 }),
  cashAppTag: varchar("cashAppTag", { length: 100 }),
  dollaTag: varchar("dollaTag", { length: 100 }),
  bankName: varchar("bankName", { length: 100 }),
  bankAccountLast4: varchar("bankAccountLast4", { length: 10 }),
  bankRoutingNumber: varchar("bankRoutingNumber", { length: 20 }),
  // Status
  accountStatus: mysqlEnum("accountStatus", ["active", "overdue", "suspended", "online_only"]).default("active").notNull(),
  address: text("address"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Parent = typeof parents.$inferSelect;
export type InsertParent = typeof parents.$inferInsert;

// ─── Students ────────────────────────────────────────────────────────────────
export const students = mysqlTable("students", {
  id: int("id").autoincrement().primaryKey(),
  parentId: int("parentId").notNull().references(() => parents.id),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  grade: varchar("grade", { length: 20 }),
  enrollmentDate: timestamp("enrollmentDate"),
  status: mysqlEnum("status", ["active", "inactive", "online_only", "suspended"]).default("active").notNull(),
  // Tuition tier & discount
  tuitionTier: mysqlEnum("tuitionTier", [
    "full",
    "discount_10",
    "discount_20",
    "discount_25",
    "discount_50",
    "discount_75",
    "full_scholarship",
  ]).default("full").notNull(),
  discountPercent: decimal("discountPercent", { precision: 5, scale: 2 }).default("0").notNull(),
  monthlyTuitionAmount: decimal("monthlyTuitionAmount", { precision: 10, scale: 2 }).default("15000").notNull(),
  // Scholarship flag
  isScholarship: boolean("isScholarship").default(false).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Student = typeof students.$inferSelect;
export type InsertStudent = typeof students.$inferInsert;

// ─── Fee Categories ───────────────────────────────────────────────────────────
export const feeCategories = mysqlTable("feeCategories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  nameEs: varchar("nameEs", { length: 100 }),
  type: mysqlEnum("type", [
    "tuition",
    "books",
    "digital_inscription",
    "physical_inscription",
    "damaged_property",
    "misc",
  ]).notNull(),
  defaultAmount: decimal("defaultAmount", { precision: 10, scale: 2 }),
  description: text("description"),
  descriptionEs: text("descriptionEs"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FeeCategory = typeof feeCategories.$inferSelect;
export type InsertFeeCategory = typeof feeCategories.$inferInsert;

// ─── Invoices ─────────────────────────────────────────────────────────────────
export const invoices = mysqlTable("invoices", {
  id: int("id").autoincrement().primaryKey(),
  invoiceNumber: varchar("invoiceNumber", { length: 30 }).notNull().unique(),
  parentId: int("parentId").notNull().references(() => parents.id),
  studentId: int("studentId").references(() => students.id),
  totalAmount: decimal("totalAmount", { precision: 10, scale: 2 }).notNull(),
  paidAmount: decimal("paidAmount", { precision: 10, scale: 2 }).default("0").notNull(),
  dueDate: timestamp("dueDate").notNull(),
  issuedDate: timestamp("issuedDate").defaultNow().notNull(),
  status: mysqlEnum("status", [
    "draft",
    "pending",
    "partial",
    "paid",
    "overdue",
    "escalated",
    "cancelled",
  ]).default("pending").notNull(),
  periodLabel: varchar("periodLabel", { length: 50 }), // e.g. "Q1 2025", "January 2025"
  notes: text("notes"),
  stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 100 }),
  stripeSessionId: varchar("stripeSessionId", { length: 100 }),
  receiptUrl: text("receiptUrl"),
  receiptKey: varchar("receiptKey", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

// ─── Invoice Line Items ───────────────────────────────────────────────────────
export const invoiceLineItems = mysqlTable("invoiceLineItems", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoiceId").notNull().references(() => invoices.id),
  feeCategoryId: int("feeCategoryId").references(() => feeCategories.id),
  studentId: int("studentId").references(() => students.id), // for family invoices — which child this line belongs to
  description: varchar("description", { length: 255 }).notNull(),
  descriptionEs: varchar("descriptionEs", { length: 255 }),
  quantity: int("quantity").default(1).notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("totalPrice", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InvoiceLineItem = typeof invoiceLineItems.$inferSelect;
export type InsertInvoiceLineItem = typeof invoiceLineItems.$inferInsert;

// ─── Payments ─────────────────────────────────────────────────────────────────
export const payments = mysqlTable("payments", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoiceId").notNull().references(() => invoices.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  method: mysqlEnum("method", ["stripe", "paypal", "cash_app", "dolla", "bank_transfer", "cash", "other"]).notNull(),
  transactionReference: varchar("transactionReference", { length: 255 }),
  paidAt: timestamp("paidAt").defaultNow().notNull(),
  notes: text("notes"),
  receiptUrl: text("receiptUrl"),
  receiptKey: varchar("receiptKey", { length: 255 }),
  recordedBy: int("recordedBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

// ─── Payment Reminders ────────────────────────────────────────────────────────
export const paymentReminders = mysqlTable("paymentReminders", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoiceId").notNull().references(() => invoices.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  type: mysqlEnum("type", [
    "seven_days_before",
    "due_today",
    "three_days_late",
    "six_days_late",
    "nine_days_late",
    "twelve_days_late",
    "fifteen_days_late",
    "eighteen_days_late",
    "twenty_one_days_late",
    "twenty_four_days_late",
    "twenty_seven_days_late",
    "thirty_days_late_escalation",
  ]).notNull(),
  channel: mysqlEnum("channel", ["email", "whatsapp", "both"]).default("both").notNull(),
  scheduledAt: timestamp("scheduledAt").notNull(),
  sentAt: timestamp("sentAt"),
  status: mysqlEnum("status", ["pending", "sent", "failed", "skipped", "paused"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  pausedAt: timestamp("pausedAt"),
  pauseReason: text("pauseReason"),
  pausedBy: int("pausedBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PaymentReminder = typeof paymentReminders.$inferSelect;
export type InsertPaymentReminder = typeof paymentReminders.$inferInsert;

// ─── Parent Notes ─────────────────────────────────────────────────────────────
export const parentNotes = mysqlTable("parentNotes", {
  id: int("id").autoincrement().primaryKey(),
  parentId: int("parentId").notNull().references(() => parents.id),
  invoiceId: int("invoiceId").references(() => invoices.id),
  content: text("content").notNull(),
  createdBy: int("createdBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ParentNote = typeof parentNotes.$inferSelect;
export type InsertParentNote = typeof parentNotes.$inferInsert;

// ─── Status History ───────────────────────────────────────────────────────────
export const statusHistory = mysqlTable("statusHistory", {
  id: int("id").autoincrement().primaryKey(),
  entityType: mysqlEnum("entityType", ["invoice", "parent", "student"]).notNull(),
  entityId: int("entityId").notNull(),
  fromStatus: varchar("fromStatus", { length: 50 }),
  toStatus: varchar("toStatus", { length: 50 }).notNull(),
  reason: text("reason"),
  eventType: varchar("eventType", { length: 50 }).default("status_change"),
  note: varchar("note", { length: 500 }),
  changedBy: int("changedBy").references(() => users.id),
  changedByName: varchar("changedByName", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type StatusHistory = typeof statusHistory.$inferSelect;
export type InsertStatusHistory = typeof statusHistory.$inferInsert;

// ─── Thank You Letters ────────────────────────────────────────────────────────
export const thankYouLetters = mysqlTable("thankYouLetters", {
  id: int("id").autoincrement().primaryKey(),
  paymentId: int("paymentId").notNull().references(() => payments.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  language: mysqlEnum("language", ["en", "es"]).default("en").notNull(),
  content: text("content").notNull(),
  sentAt: timestamp("sentAt"),
  sentVia: mysqlEnum("sentVia", ["email", "whatsapp", "both"]),
  documentUrl: text("documentUrl"),
  documentKey: varchar("documentKey", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ThankYouLetter = typeof thankYouLetters.$inferSelect;
export type InsertThankYouLetter = typeof thankYouLetters.$inferInsert;

// ─── Message Templates ────────────────────────────────────────────────────────
export const messageTemplates = mysqlTable("messageTemplates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  channel: mysqlEnum("channel", ["email", "whatsapp"]).notNull(),
  language: mysqlEnum("language", ["en", "es", "both"]).default("en").notNull(),
  subject: varchar("subject", { length: 500 }),
  body: text("body").notNull(),
  variables: json("variables").$type<string[]>(),
  isDefault: boolean("isDefault").default(false).notNull(),
  category: mysqlEnum("category", ["reminder", "receipt", "thank_you", "bulk", "general"]).default("general").notNull(),
  createdBy: int("createdBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MessageTemplate = typeof messageTemplates.$inferSelect;
export type InsertMessageTemplate = typeof messageTemplates.$inferInsert;

// ─── Bulk Email Jobs ──────────────────────────────────────────────────────────
export const bulkEmailJobs = mysqlTable("bulkEmailJobs", {
  id: int("id").autoincrement().primaryKey(),
  subject: varchar("subject", { length: 500 }).notNull(),
  body: text("body").notNull(),
  channel: mysqlEnum("channel", ["email", "whatsapp", "both"]).default("email").notNull(),
  templateId: int("templateId").references(() => messageTemplates.id),
  recipientCount: int("recipientCount").default(0).notNull(),
  sentCount: int("sentCount").default(0).notNull(),
  status: mysqlEnum("status", ["draft", "sending", "completed", "failed"]).default("draft").notNull(),
  sentBy: int("sentBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type BulkEmailJob = typeof bulkEmailJobs.$inferSelect;
export type InsertBulkEmailJob = typeof bulkEmailJobs.$inferInsert;

// ─── Bulk Email Recipients ────────────────────────────────────────────────────
export const bulkEmailRecipients = mysqlTable("bulkEmailRecipients", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("jobId").notNull().references(() => bulkEmailJobs.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  status: mysqlEnum("status", ["pending", "sent", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  sentAt: timestamp("sentAt"),
});

export type BulkEmailRecipient = typeof bulkEmailRecipients.$inferSelect;
export type InsertBulkEmailRecipient = typeof bulkEmailRecipients.$inferInsert;

// ─── Scholarships ─────────────────────────────────────────────────────────────
export const scholarships = mysqlTable("scholarships", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => students.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  // Scholarship details
  name: varchar("name", { length: 255 }).notNull(), // e.g. "Merit Scholarship 2025"
  tuitionTier: mysqlEnum("tuitionTier", [
    "full",
    "discount_10",
    "discount_20",
    "discount_25",
    "discount_50",
    "discount_75",
    "full_scholarship",
  ]).default("full_scholarship").notNull(),
  discountPercent: decimal("discountPercent", { precision: 5, scale: 2 }).default("100").notNull(),
  startDate: timestamp("startDate").notNull(),
  endDate: timestamp("endDate"),
  status: mysqlEnum("status", ["active", "warning", "probation", "revoked", "expired"]).default("active").notNull(),
  conditions: text("conditions"), // Academic/behavioral conditions
  notes: text("notes"),
  grantedBy: int("grantedBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Scholarship = typeof scholarships.$inferSelect;
export type InsertScholarship = typeof scholarships.$inferInsert;

// ─── Scholarship Violations ───────────────────────────────────────────────────
export const scholarshipViolations = mysqlTable("scholarshipViolations", {
  id: int("id").autoincrement().primaryKey(),
  scholarshipId: int("scholarshipId").notNull().references(() => scholarships.id),
  studentId: int("studentId").notNull().references(() => students.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  violationType: mysqlEnum("violationType", [
    "late_payment",
    "non_payment_inscription",
    "non_payment_books",
    "excessive_tardiness",
    "low_academic_production",
    "behavioral_issue",
    "attendance",
    "other",
  ]).notNull(),
  severity: mysqlEnum("severity", ["minor", "moderate", "major", "critical"]).default("minor").notNull(),
  description: text("description").notNull(),
  occurredAt: timestamp("occurredAt").defaultNow().notNull(),
  warningEmailSent: boolean("warningEmailSent").default(false).notNull(),
  warningEmailSentAt: timestamp("warningEmailSentAt"),
  warningEmailLanguage: mysqlEnum("warningEmailLanguage", ["en", "es"]).default("en").notNull(),
  warningEmailContent: text("warningEmailContent"),
  resolvedAt: timestamp("resolvedAt"),
  resolvedNotes: text("resolvedNotes"),
  recordedBy: int("recordedBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ScholarshipViolation = typeof scholarshipViolations.$inferSelect;
export type InsertScholarshipViolation = typeof scholarshipViolations.$inferInsert;

// ─── Team Invites ─────────────────────────────────────────────────────────────
export const teamInvites = mysqlTable("teamInvites", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["super_admin", "admin", "staff"]).default("staff").notNull(),
  token: varchar("token", { length: 128 }).notNull().unique(),
  invitedBy: int("invitedBy").references(() => users.id),
  inviterName: varchar("inviterName", { length: 255 }),
  status: mysqlEnum("status", ["pending", "accepted", "revoked", "expired"]).default("pending").notNull(),
  acceptedBy: int("acceptedBy").references(() => users.id),
  acceptedAt: timestamp("acceptedAt"),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type TeamInvite = typeof teamInvites.$inferSelect;
export type InsertTeamInvite = typeof teamInvites.$inferInsert;

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendance = mysqlTable("attendance", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => students.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD stored as string for easy querying
  status: mysqlEnum("status", ["present", "absent", "tardy", "excused", "holiday"]).notNull(),
  notes: text("notes"),
  notificationSent: boolean("notificationSent").default(false).notNull(),
  notificationSentAt: timestamp("notificationSentAt"),
  notificationChannel: mysqlEnum("notificationChannel", ["email", "whatsapp", "both"]),
  recordedBy: int("recordedBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = typeof attendance.$inferInsert;

// ─── Student Offers (future-term quotes / placeholders) ───────────────────────
export const studentOffers = mysqlTable("studentOffers", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => students.id),
  parentId: int("parentId").notNull().references(() => parents.id),
  termName: varchar("termName", { length: 100 }).notNull(),        // e.g. "Fall 2026", "2026-2027"
  tuitionAmount: decimal("tuitionAmount", { precision: 10, scale: 2 }).notNull(),
  discountPercent: decimal("discountPercent", { precision: 5, scale: 2 }).default("0").notNull(),
  notes: text("notes"),
  status: mysqlEnum("status", ["pending", "accepted", "declined", "converted"]).default("pending").notNull(),
  createdBy: int("createdBy").references(() => users.id),
  createdByName: varchar("createdByName", { length: 255 }),
  convertedAt: timestamp("convertedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type StudentOffer = typeof studentOffers.$inferSelect;
export type InsertStudentOffer = typeof studentOffers.$inferInsert;
