import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getPendingReminders,
  getRemindersByInvoice,
  getAllReminders,
  updateReminder,
  getParentById,
  getInvoiceById,
} from "../db";
import { generateReminderContent } from "../services/documents";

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

        // Skip if invoice is already paid or cancelled
        if (invoice.status === "paid" || invoice.status === "cancelled") {
          await updateReminder(reminder.id, { status: "skipped" });
          continue;
        }

        const now = new Date();
        const dueDate = new Date(invoice.dueDate);
        const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

        const lang = parent.preferredLanguage ?? "en";
        const { subject, body } = generateReminderContent({
          parent,
          invoice,
          daysOverdue,
          language: lang,
        });

        // Mark as sent (actual sending would be done via email/WhatsApp service)
        await updateReminder(reminder.id, {
          status: "sent",
          sentAt: new Date(),
        });

        results.push({
          reminderId: reminder.id,
          parentName: `${parent.firstName} ${parent.lastName}`,
          subject,
          status: "sent",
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

  markSkipped: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await updateReminder(input.id, { status: "skipped" });
      return { success: true };
    }),

  processDue: protectedProcedure.mutation(async () => {
    const pending = await getPendingReminders();
    const results = [];
    for (const reminder of pending) {
      try {
        const [invoice, parent] = await Promise.all([
          getInvoiceById(reminder.invoiceId),
          getParentById(reminder.parentId),
        ]);
        if (!invoice || !parent || invoice.status === "paid" || invoice.status === "cancelled") {
          await updateReminder(reminder.id, { status: "skipped" });
          continue;
        }
        await updateReminder(reminder.id, { status: "sent", sentAt: new Date() });
        results.push({ reminderId: reminder.id, status: "sent" });
      } catch (err) {
        await updateReminder(reminder.id, { status: "failed", errorMessage: String(err) });
      }
    }
    return { processed: results.length, results };
  }),

  sendManual: protectedProcedure
    .input(z.object({ reminderId: z.number() }))
    .mutation(async ({ input }) => {
      await updateReminder(input.reminderId, { status: "sent", sentAt: new Date() });
      return { success: true };
    }),
});
