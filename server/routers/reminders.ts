import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getPendingReminders,
  getRemindersByInvoice,
  getAllReminders,
  updateReminder,
  getParentById,
  getInvoiceById,
  getStudentById,
} from "../db";
import { sendEmail, buildReminderEmail } from "../services/email";
import { processOverdueReminders, getLastRunResult, getNextRunAt } from "../services/reminderCron";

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

export const remindersRouter = router({
  list: protectedProcedure.query(async () => {
    return getAllReminders();
  }),

  listByInvoice: protectedProcedure
    .input(z.object({ invoiceId: z.number() }))
    .query(async ({ input }) => {
      return getRemindersByInvoice(input.invoiceId);
    }),

  processPending: protectedProcedure.mutation(async () => {
    const pending = await getPendingReminders();
    const results = [];

    for (const reminder of pending) {
      try {
        const [invoice, parent] = await Promise.all([
          getInvoiceById(reminder.invoiceId),
          getParentById(reminder.parentId),
        ]);

        if (!invoice || !parent) {
          await updateReminder(reminder.id, { status: "skipped" });
          continue;
        }

        if (invoice.status === "paid" || invoice.status === "cancelled") {
          await updateReminder(reminder.id, { status: "skipped" });
          continue;
        }

        const now = new Date();
        const dueDate = new Date(invoice.dueDate);
        const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
        const lang = (parent.preferredLanguage ?? "en") as "en" | "es";

        // Get student name if available
        let studentName = "your student";
        if (invoice.studentId) {
          const student = await getStudentById(invoice.studentId);
          if (student) studentName = `${student.firstName} ${student.lastName}`;
        }

        const reminderType = getReminderEmailType(reminder.type, daysOverdue);

        const { subject, html } = buildReminderEmail(reminderType, {
          parentName: `${parent.firstName} ${parent.lastName}`,
          studentName,
          invoiceNumber: invoice.invoiceNumber,
          amount: formatMXNAmount(invoice.totalAmount),
          dueDate: new Date(invoice.dueDate).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
          daysOverdue,
          paymentLinks: {
            paypal: parent.paypalEmail ? `https://paypal.me/${parent.paypalEmail}` : undefined,
            cashApp: parent.cashAppTag ? `https://cash.app/$${parent.cashAppTag}` : undefined,
            dolla: parent.dollaTag ? `https://dolla.app/${parent.dollaTag}` : undefined,
          },
          lang,
        });

        let emailSent = false;
        let emailError: string | undefined;
        if (parent.email) {
          const result = await sendEmail({ to: parent.email, subject, html });
          emailSent = result.success;
          emailError = result.error;
        } else {
          emailError = "No email address on file";
        }

        await updateReminder(reminder.id, {
          status: emailSent ? "sent" : "failed",
          sentAt: emailSent ? new Date() : undefined,
          errorMessage: emailSent ? undefined : emailError,
        });

        results.push({
          reminderId: reminder.id,
          parentName: `${parent.firstName} ${parent.lastName}`,
          email: parent.email,
          subject,
          status: emailSent ? "sent" : "failed",
        });
      } catch (err) {
        await updateReminder(reminder.id, {
          status: "failed",
          errorMessage: String(err),
        });
      }
    }

    return { processed: results.length, results };
  }),

  sendManual: protectedProcedure
    .input(z.object({ reminderId: z.number() }))
    .mutation(async ({ input }) => {
      const reminders = await getAllReminders();
      const reminder = reminders.find((r) => r.id === input.reminderId);
      if (!reminder) throw new Error("Reminder not found");

      const [invoice, parent] = await Promise.all([
        getInvoiceById(reminder.invoiceId),
        getParentById(reminder.parentId),
      ]);

      if (!invoice || !parent) throw new Error("Invoice or parent not found");

      const now = new Date();
      const dueDate = new Date(invoice.dueDate);
      const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
      const lang = (parent.preferredLanguage ?? "en") as "en" | "es";

      let studentName = "your student";
      if (invoice.studentId) {
        const student = await getStudentById(invoice.studentId);
        if (student) studentName = `${student.firstName} ${student.lastName}`;
      }

      const reminderType = getReminderEmailType(reminder.type, daysOverdue);

      const { subject, html } = buildReminderEmail(reminderType, {
        parentName: `${parent.firstName} ${parent.lastName}`,
        studentName,
        invoiceNumber: invoice.invoiceNumber,
        amount: formatMXNAmount(invoice.totalAmount),
        dueDate: new Date(invoice.dueDate).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
        daysOverdue,
        paymentLinks: {
          paypal: parent.paypalEmail ? `https://paypal.me/${parent.paypalEmail}` : undefined,
          cashApp: parent.cashAppTag ? `https://cash.app/$${parent.cashAppTag}` : undefined,
          dolla: parent.dollaTag ? `https://dolla.app/${parent.dollaTag}` : undefined,
        },
        lang,
      });

      let emailSent = false;
      let emailError: string | undefined;
      if (parent.email) {
        const result = await sendEmail({ to: parent.email, subject, html });
        emailSent = result.success;
        emailError = result.error;
      } else {
        emailError = "No email address on file";
      }

      await updateReminder(reminder.id, {
        status: emailSent ? "sent" : "failed",
        sentAt: emailSent ? new Date() : undefined,
        errorMessage: emailSent ? undefined : emailError,
      });

      return { success: emailSent, error: emailError };
    }),

  markSkipped: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await updateReminder(input.id, { status: "skipped" });
      return { success: true };
    }),

  pause: protectedProcedure
    .input(z.object({ id: z.number(), reason: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      await updateReminder(input.id, {
        status: "paused",
        pauseReason: input.reason,
        pausedAt: new Date(),
        pausedBy: ctx.user?.id ?? null,
      });
      return { success: true };
    }),

  resume: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await updateReminder(input.id, {
        status: "pending",
        pauseReason: null,
        pausedAt: null,
        pausedBy: null,
      });
      return { success: true };
    }),

  // ─── Cron status & manual trigger ──────────────────────────────────────────

  getCronStatus: protectedProcedure.query(async () => {
    const lastRun = getLastRunResult();
    const nextRun = getNextRunAt();
    const pending = await getPendingReminders();
    return {
      lastRun: lastRun ? {
        ranAt: lastRun.ranAt,
        processed: lastRun.processed,
        sent: lastRun.sent,
        skipped: lastRun.skipped,
        failed: lastRun.failed,
        errors: lastRun.errors,
      } : null,
      nextRunAt: nextRun,
      pendingCount: pending.length,
    };
  }),

  runNow: protectedProcedure.mutation(async () => {
    const result = await processOverdueReminders();
    return {
      processed: result.processed,
      sent: result.sent,
      skipped: result.skipped,
      failed: result.failed,
      errors: result.errors,
    };
  }),
});
