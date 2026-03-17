import { and, desc, eq, gte, lte, or, sql, isNull, ne } from "drizzle-orm";
import mysql2 from "mysql2";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  parents,
  students,
  feeCategories,
  invoices,
  invoiceLineItems,
  payments,
  paymentReminders,
  parentNotes,
  statusHistory,
  thankYouLetters,
  type InsertParent,
  type InsertStudent,
  type InsertFeeCategory,
  type InsertInvoice,
  type InsertInvoiceLineItem,
  type InsertPayment,
  type InsertPaymentReminder,
  type InsertParentNote,
  type InsertStatusHistory,
  type InsertThankYouLetter,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      // Use a connection pool with keep-alive to prevent ECONNRESET on idle connections
      const pool = mysql2.createPool({
        uri: process.env.DATABASE_URL,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
        connectTimeout: 30000,
      });
      _db = drizzle(pool);
      console.log("[Database] Connection pool created with keep-alive");
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  textFields.forEach((field) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  });
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Parents ──────────────────────────────────────────────────────────────────
export async function getAllParents() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(parents).orderBy(desc(parents.createdAt));
}

export async function getParentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(parents).where(eq(parents.id, id)).limit(1);
  return result[0];
}

export async function createParent(data: InsertParent) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(parents).values(data);
  return result[0];
}

export async function updateParent(id: number, data: Partial<InsertParent>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(parents).set(data).where(eq(parents.id, id));
}

export async function deleteParent(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(parents).where(eq(parents.id, id));
}

// ─── Students ─────────────────────────────────────────────────────────────────
export async function getStudentsByParent(parentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(students).where(eq(students.parentId, parentId));
}

export async function getAllStudents() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(students).orderBy(desc(students.createdAt));
}

export async function getStudentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(students).where(eq(students.id, id)).limit(1);
  return result[0];
}

export async function createStudent(data: InsertStudent) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(students).values(data);
}

export async function updateStudent(id: number, data: Partial<InsertStudent>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(students).set(data).where(eq(students.id, id));
}

export async function deleteStudent(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(students).where(eq(students.id, id));
}

// ─── Fee Categories ───────────────────────────────────────────────────────────
export async function getAllFeeCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(feeCategories).where(eq(feeCategories.isActive, true));
}

export async function createFeeCategory(data: InsertFeeCategory) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(feeCategories).values(data);
}

export async function updateFeeCategory(id: number, data: Partial<InsertFeeCategory>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(feeCategories).set(data).where(eq(feeCategories.id, id));
}

// ─── Invoices ─────────────────────────────────────────────────────────────────
export async function getAllInvoices() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(invoices).orderBy(desc(invoices.createdAt));
}

export async function getInvoicesByParent(parentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(invoices).where(eq(invoices.parentId, parentId)).orderBy(desc(invoices.createdAt));
}

export async function getInvoiceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  return result[0];
}

export async function createInvoice(data: InsertInvoice) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(invoices).values(data);
  return result[0];
}

export async function updateInvoice(id: number, data: Partial<InsertInvoice>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(invoices).set(data).where(eq(invoices.id, id));
}

export async function getOverdueInvoices() {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  return db
    .select()
    .from(invoices)
    .where(
      and(
        lte(invoices.dueDate, now),
        or(eq(invoices.status, "pending"), eq(invoices.status, "partial"), eq(invoices.status, "overdue"))
      )
    );
}

export async function getInvoicesForReminders() {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return db
    .select()
    .from(invoices)
    .where(
      and(
        or(eq(invoices.status, "pending"), eq(invoices.status, "partial"), eq(invoices.status, "overdue")),
        lte(invoices.dueDate, sevenDaysFromNow)
      )
    );
}

// ─── Invoice Line Items ───────────────────────────────────────────────────────
export async function getLineItemsByInvoice(invoiceId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(invoiceLineItems).where(eq(invoiceLineItems.invoiceId, invoiceId));
}

export async function createLineItem(data: InsertInvoiceLineItem) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(invoiceLineItems).values(data);
}

export async function deleteLineItemsByInvoice(invoiceId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(invoiceLineItems).where(eq(invoiceLineItems.invoiceId, invoiceId));
}

// ─── Payments ─────────────────────────────────────────────────────────────────
export async function getPaymentsByInvoice(invoiceId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(payments).where(eq(payments.invoiceId, invoiceId)).orderBy(desc(payments.paidAt));
}

export async function getPaymentsByParent(parentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(payments).where(eq(payments.parentId, parentId)).orderBy(desc(payments.paidAt));
}

export async function getAllPayments() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(payments).orderBy(desc(payments.paidAt));
}

export async function createPayment(data: InsertPayment) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(payments).values(data);
  return result[0];
}

export async function updatePayment(id: number, data: Partial<InsertPayment>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(payments).set(data).where(eq(payments.id, id));
}

export async function getPaymentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  return result[0];
}

// ─── Payment Reminders ────────────────────────────────────────────────────────
export async function getPendingReminders() {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  return db
    .select()
    .from(paymentReminders)
    .where(and(eq(paymentReminders.status, "pending"), lte(paymentReminders.scheduledAt, now)));
}

export async function getRemindersByInvoice(invoiceId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(paymentReminders).where(eq(paymentReminders.invoiceId, invoiceId)).orderBy(desc(paymentReminders.scheduledAt));
}

export async function createReminder(data: InsertPaymentReminder) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(paymentReminders).values(data);
}

export async function updateReminder(id: number, data: Partial<InsertPaymentReminder>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(paymentReminders).set(data).where(eq(paymentReminders.id, id));
}

// ─── Parent Notes ─────────────────────────────────────────────────────────────
export async function getNotesByParent(parentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(parentNotes).where(eq(parentNotes.parentId, parentId)).orderBy(desc(parentNotes.createdAt));
}

export async function createParentNote(data: InsertParentNote) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(parentNotes).values(data);
}

export async function deleteParentNote(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(parentNotes).where(eq(parentNotes.id, id));
}

// ─── Status History ───────────────────────────────────────────────────────────
export async function getStatusHistory(entityType: string, entityId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(statusHistory)
    .where(and(eq(statusHistory.entityType, entityType as any), eq(statusHistory.entityId, entityId)))
    .orderBy(desc(statusHistory.createdAt));
}

export async function createStatusHistory(data: InsertStatusHistory) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(statusHistory).values(data);
}

// ─── Thank You Letters ────────────────────────────────────────────────────────
export async function createThankYouLetter(data: InsertThankYouLetter) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(thankYouLetters).values(data);
}

export async function getThankYouLettersByParent(parentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(thankYouLetters).where(eq(thankYouLetters.parentId, parentId)).orderBy(desc(thankYouLetters.createdAt));
}

// ─── Dashboard / Projections ──────────────────────────────────────────────────
export async function getDashboardSummary() {
  const db = await getDb();
  if (!db) return null;

  const [totalParentsResult] = await db.select({ count: sql<number>`count(*)` }).from(parents);
  const [totalStudentsResult] = await db.select({ count: sql<number>`count(*)` }).from(students);
  const [overdueResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(invoices)
    .where(or(eq(invoices.status, "overdue"), eq(invoices.status, "escalated")));
  const [totalOutstandingResult] = await db
    .select({ total: sql<string>`COALESCE(SUM(totalAmount - paidAmount), 0)` })
    .from(invoices)
    .where(or(eq(invoices.status, "pending"), eq(invoices.status, "partial"), eq(invoices.status, "overdue")));
  const [totalCollectedResult] = await db
    .select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
    .from(payments);

  return {
    totalParents: Number(totalParentsResult?.count ?? 0),
    totalStudents: Number(totalStudentsResult?.count ?? 0),
    overdueCount: Number(overdueResult?.count ?? 0),
    totalOutstanding: parseFloat(totalOutstandingResult?.total ?? "0"),
    totalCollected: parseFloat(totalCollectedResult?.total ?? "0"),
  };
}

export async function getQuarterlyProjections() {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  const currentYear = now.getFullYear();

  const quarters = [
    { label: "Q1", start: new Date(currentYear, 0, 1), end: new Date(currentYear, 2, 31) },
    { label: "Q2", start: new Date(currentYear, 3, 1), end: new Date(currentYear, 5, 30) },
    { label: "Q3", start: new Date(currentYear, 6, 1), end: new Date(currentYear, 8, 30) },
    { label: "Q4", start: new Date(currentYear, 9, 1), end: new Date(currentYear, 11, 31) },
  ];

  const results = await Promise.all(
    quarters.map(async (q) => {
      const [expected] = await db
        .select({ total: sql<string>`COALESCE(SUM(totalAmount), 0)` })
        .from(invoices)
        .where(and(gte(invoices.dueDate, q.start), lte(invoices.dueDate, q.end)));
      const [collected] = await db
        .select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
        .from(payments)
        .where(and(gte(payments.paidAt, q.start), lte(payments.paidAt, q.end)));
      return {
        quarter: q.label,
        expected: parseFloat(expected?.total ?? "0"),
        collected: parseFloat(collected?.total ?? "0"),
        outstanding: parseFloat(expected?.total ?? "0") - parseFloat(collected?.total ?? "0"),
      };
    })
  );

  return results;
}

export async function getMonthlyPaymentTrend() {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const result = await db
    .select({
      month: sql<string>`DATE_FORMAT(paidAt, '%Y-%m')`,
      total: sql<string>`SUM(amount)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(payments)
    .where(gte(payments.paidAt, sixMonthsAgo))
    .groupBy(sql`DATE_FORMAT(paidAt, '%Y-%m')`)
    .orderBy(sql`DATE_FORMAT(paidAt, '%Y-%m')`);

  return result;
}

export async function generateInvoiceNumber(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const now = new Date();
  const prefix = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [lastInvoice] = await db
    .select({ invoiceNumber: invoices.invoiceNumber })
    .from(invoices)
    .where(sql`invoiceNumber LIKE ${prefix + "%"}`)
    .orderBy(desc(invoices.id))
    .limit(1);
  if (!lastInvoice) return `${prefix}-001`;
  const lastNum = parseInt(lastInvoice.invoiceNumber.split("-").pop() ?? "0");
  return `${prefix}-${String(lastNum + 1).padStart(3, "0")}`;
}

// ─── Reminder Scheduling ──────────────────────────────────────────────────────
export async function scheduleRemindersForInvoice(
  invoiceId: number,
  parentId: number,
  dueDate: Date
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const reminderTypes: Array<{
    type: "seven_days_before" | "due_today" | "three_days_late" | "six_days_late" | "nine_days_late" | "twelve_days_late" | "fifteen_days_late" | "eighteen_days_late" | "twenty_one_days_late" | "twenty_four_days_late" | "twenty_seven_days_late" | "thirty_days_late_escalation";
    offsetDays: number;
  }> = [
    { type: "seven_days_before", offsetDays: -7 },
    { type: "due_today", offsetDays: 0 },
    { type: "three_days_late", offsetDays: 3 },
    { type: "six_days_late", offsetDays: 6 },
    { type: "nine_days_late", offsetDays: 9 },
    { type: "twelve_days_late", offsetDays: 12 },
    { type: "fifteen_days_late", offsetDays: 15 },
    { type: "eighteen_days_late", offsetDays: 18 },
    { type: "twenty_one_days_late", offsetDays: 21 },
    { type: "twenty_four_days_late", offsetDays: 24 },
    { type: "twenty_seven_days_late", offsetDays: 27 },
    { type: "thirty_days_late_escalation", offsetDays: 30 },
  ];

  for (const reminder of reminderTypes) {
    const scheduledAt = new Date(dueDate.getTime() + reminder.offsetDays * 24 * 60 * 60 * 1000);
    // Only schedule future reminders
    if (scheduledAt > new Date() || reminder.offsetDays <= 0) {
      await db.insert(paymentReminders).values({
        invoiceId,
        parentId,
        type: reminder.type,
        channel: "both",
        scheduledAt,
        status: "pending",
      });
    }
  }
}

export async function getAllReminders() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(paymentReminders).orderBy(paymentReminders.scheduledAt);
}

export async function getFeeBreakdown() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select({
    type: feeCategories.type,
    total: sql<string>`COALESCE(SUM(${invoiceLineItems.totalPrice}), 0)`,
  })
    .from(invoiceLineItems)
    .leftJoin(feeCategories, eq(invoiceLineItems.feeCategoryId, feeCategories.id))
    .groupBy(feeCategories.type);
  return result;
}
