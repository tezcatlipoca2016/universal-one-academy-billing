/**
 * Automatic Overdue Reminder Cron Service
 * Runs every day at 8:00 AM server time.
 * Processes all pending reminders whose scheduledAt time has passed,
 * sends emails to parents, and marks them as sent or failed.
 */

import {
  getPendingReminders,
  getInvoiceById,
  getParentById,
  getStudentById,
  updateReminder,
  getOverdueInvoices,
  resetDbConnection,
} from "../db";
import { sendEmail, buildReminderEmail } from "./email";

// ─── State tracking ───────────────────────────────────────────────────────────

export interface CronRunResult {
  ranAt: Date;
  processed: number;
  sent: number;
  skipped: number;
  failed: number;
  errors: string[];
}

let lastRunResult: CronRunResult | null = null;
let nextRunAt: Date | null = null;
let cronTimer: ReturnType<typeof setTimeout> | null = null;

export function getLastRunResult(): CronRunResult | null {
  return lastRunResult;
}

export function getNextRunAt(): Date | null {
  return nextRunAt;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatMXNAmount(amount: string | number): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(num) + " MXN";
}

function getReminderEmailType(type: string, daysOverdue: number): "7day" | "due" | "overdue" | "escalated" {
  if (type === "seven_days_before") return "7day";
  if (type === "due_today") return "due";
  if (type === "thirty_days_late_escalation" || daysOverdue >= 30) return "escalated";
  return "overdue";
}

function isConnectionError(err: unknown): boolean {
  const msg = String((err as any)?.message ?? err);
  return /Failed query|ECONNRESET|ECONNREFUSED|ETIMEDOUT|PROTOCOL_CONNECTION_LOST|ER_CON_COUNT_ERROR/i.test(msg);
}

async function withRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isConnectionError(err)) {
      console.warn(`[ReminderCron] Connection error in ${label}, resetting pool and retrying...`);
      resetDbConnection();
      return await fn();
    }
    throw err;
  }
}

// ─── Core processing logic ────────────────────────────────────────────────────

export async function processOverdueReminders(): Promise<CronRunResult> {
  const result: CronRunResult = {
    ranAt: new Date(),
    processed: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  console.log("[ReminderCron] Starting overdue reminder processing...");

  try {
    // Step 1: Auto-schedule reminders for any overdue invoices that don't have them yet
    const overdueInvoices = await withRetry("getOverdueInvoices", getOverdueInvoices);
    for (const invoice of overdueInvoices) {
      // Mark as overdue if still pending — status update handled by invoice router
      void invoice;
    }

    // Step 2: Process all pending reminders due now or in the past
    const pending = await withRetry("getPendingReminders", getPendingReminders);
    console.log(`[ReminderCron] Found ${pending.length} pending reminders to process`);

    for (const reminder of pending) {
      result.processed++;

      try {
        const [invoice, parent] = await Promise.all([
          withRetry("getInvoiceById", () => getInvoiceById(reminder.invoiceId)),
          withRetry("getParentById", () => getParentById(reminder.parentId)),
        ]);

        // Skip if invoice or parent not found
        if (!invoice || !parent) {
          await updateReminder(reminder.id, { status: "skipped" });
          result.skipped++;
          continue;
        }

        // Skip if invoice is already paid or cancelled
        if (invoice.status === "paid" || invoice.status === "cancelled") {
          await updateReminder(reminder.id, { status: "skipped" });
          result.skipped++;
          continue;
        }

        // Skip if parent has no email
        if (!parent.email) {
          await updateReminder(reminder.id, { status: "skipped" });
          result.skipped++;
          continue;
        }

        const now = new Date();
        const dueDate = new Date(invoice.dueDate);
        const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
        const lang = (parent.preferredLanguage ?? "en") as "en" | "es";

        // Get student name
        let studentName = lang === "es" ? "su estudiante" : "your student";
        if (invoice.studentId) {
          const student = await withRetry("getStudentById", () => getStudentById(invoice.studentId!));
          if (student) studentName = `${student.firstName} ${student.lastName}`;
        }

        const reminderType = getReminderEmailType(reminder.type, daysOverdue);

        const { subject, html } = buildReminderEmail(reminderType, {
          parentName: `${parent.firstName} ${parent.lastName}`,
          studentName,
          invoiceNumber: invoice.invoiceNumber,
          amount: formatMXNAmount(invoice.totalAmount),
          dueDate: dueDate.toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
          daysOverdue,
          paymentLinks: {
            paypal: parent.paypalEmail ? `https://paypal.me/${parent.paypalEmail}` : undefined,
            cashApp: parent.cashAppTag ? `https://cash.app/${parent.cashAppTag}` : undefined,
            dolla: parent.dollaTag ? `https://dolla.app/${parent.dollaTag}` : undefined,
          },
          lang,
        });

        const emailResult = await sendEmail({ to: parent.email, subject, html });

        if (emailResult.success) {
          await updateReminder(reminder.id, {
            status: "sent",
            sentAt: new Date(),
          });
          result.sent++;
          console.log(`[ReminderCron] Sent ${reminderType} reminder for invoice ${invoice.invoiceNumber} to ${parent.email}`);
        } else {
          await updateReminder(reminder.id, { status: "failed" });
          result.failed++;
          result.errors.push(`Invoice ${invoice.invoiceNumber}: ${emailResult.error}`);
          console.error(`[ReminderCron] Failed to send reminder for invoice ${invoice.invoiceNumber}: ${emailResult.error}`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.failed++;
        result.errors.push(`Reminder ${reminder.id}: ${msg}`);
        console.error(`[ReminderCron] Error processing reminder ${reminder.id}:`, msg);
        try {
          await updateReminder(reminder.id, { status: "failed" });
        } catch {
          // ignore secondary error
        }
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    result.errors.push(`Fatal: ${msg}`);
    console.error("[ReminderCron] Fatal error:", msg);
  }

  lastRunResult = result;
  console.log(`[ReminderCron] Done. Processed: ${result.processed}, Sent: ${result.sent}, Skipped: ${result.skipped}, Failed: ${result.failed}`);
  return result;
}

// ─── Scheduler ────────────────────────────────────────────────────────────────

function getNextRunTime(): Date {
  const now = new Date();
  const next = new Date(now);
  // Run daily at 8:00 AM
  next.setHours(8, 0, 0, 0);
  if (next <= now) {
    // Already past 8 AM today — schedule for tomorrow
    next.setDate(next.getDate() + 1);
  }
  return next;
}

export function startReminderCron(): void {
  const scheduleNext = () => {
    const next = getNextRunTime();
    nextRunAt = next;
    const msUntilNext = next.getTime() - Date.now();

    console.log(`[ReminderCron] Next run scheduled for ${next.toISOString()} (in ${Math.round(msUntilNext / 60000)} minutes)`);

    cronTimer = setTimeout(async () => {
      await processOverdueReminders();
      scheduleNext(); // reschedule for next day
    }, msUntilNext);
  };

  scheduleNext();
}

export function stopReminderCron(): void {
  if (cronTimer) {
    clearTimeout(cronTimer);
    cronTimer = null;
    console.log("[ReminderCron] Stopped.");
  }
}
