import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createPayment,
  getPaymentById,
  getAllPayments,
  getPaymentsByParent,
  getPaymentsByInvoice,
  getInvoiceById,
  updateInvoice,
  updatePayment,
  createStatusHistory,
  createThankYouLetter,
  getParentById,
  getStudentById,
  getDb,
} from "../db";
import { messageTemplates } from "../../drizzle/schema";
import { storagePut } from "../storage";
import { generateReceiptPDF, generateThankYouLetterContent } from "../services/documents";
import { sendEmail, buildThankYouEmail, buildReceiptEmail } from "../services/email";

function formatMXNAmount(amount: string | number): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(num) + " MXN";
}

export const paymentsRouter = router({
  list: protectedProcedure.query(async () => {
    return getAllPayments();
  }),

  listByParent: protectedProcedure
    .input(z.object({ parentId: z.number() }))
    .query(async ({ input }) => {
      return getPaymentsByParent(input.parentId);
    }),

  listByInvoice: protectedProcedure
    .input(z.object({ invoiceId: z.number() }))
    .query(async ({ input }) => {
      return getPaymentsByInvoice(input.invoiceId);
    }),

  record: protectedProcedure
    .input(z.object({
      invoiceId: z.number(),
      amount: z.string(),
      method: z.enum(["stripe", "paypal", "cash_app", "dolla", "bank_transfer", "cash", "other"]),
      transactionReference: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
      paidAt: z.date().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const invoice = await getInvoiceById(input.invoiceId);
      if (!invoice) throw new Error("Invoice not found");

      const parent = await getParentById(invoice.parentId);
      if (!parent) throw new Error("Parent not found");

      const paymentAmount = parseFloat(input.amount);
      const paidSoFar = parseFloat(invoice.paidAmount ?? "0");
      const total = parseFloat(invoice.totalAmount);
      const newPaidAmount = paidSoFar + paymentAmount;

      // Create payment record
      await createPayment({
        invoiceId: input.invoiceId,
        parentId: invoice.parentId,
        amount: input.amount,
        method: input.method,
        transactionReference: input.transactionReference,
        notes: input.notes,
        paidAt: input.paidAt ?? new Date(),
        recordedBy: ctx.user.id,
      });

      // Get the payment we just created
      const allPayments = await getPaymentsByInvoice(input.invoiceId);
      const newPayment = allPayments[0];

      // Update invoice paid amount and status
      const newStatus = newPaidAmount >= total ? "paid" : newPaidAmount > 0 ? "partial" : invoice.status;
      const oldStatus = invoice.status;

      await updateInvoice(input.invoiceId, {
        paidAmount: newPaidAmount.toFixed(2),
        status: newStatus as any,
      });

      // Log payment event in the activity timeline
      const methodLabel: Record<string, string> = {
        stripe: "Stripe", paypal: "PayPal", cash_app: "Cash App",
        dolla: "Dolla", bank_transfer: "Bank Transfer", cash: "Cash", other: "Other",
      };
      await createStatusHistory({
        entityType: "invoice",
        entityId: input.invoiceId,
        fromStatus: oldStatus,
        toStatus: newStatus,
        changedBy: ctx.user.id,
        changedByName: ctx.user.name ?? ctx.user.email ?? "Unknown",
        eventType: "payment",
        note: `Payment of ${formatMXNAmount(input.amount)} recorded · ${methodLabel[input.method] ?? input.method}`,
      });

      if (newStatus !== oldStatus) {
        await createStatusHistory({
          entityType: "invoice",
          entityId: input.invoiceId,
          fromStatus: oldStatus,
          toStatus: newStatus,
          changedBy: ctx.user.id,
          changedByName: ctx.user.name ?? ctx.user.email ?? "Unknown",
          eventType: "status_change",
        });
      }

      // Generate receipt PDF
      let receiptUrl: string | undefined;
      try {
        const receiptBuffer = await generateReceiptPDF({
          invoice,
          payment: { ...newPayment!, amount: input.amount, method: input.method },
          parent,
        });
        const receiptKey = `receipts/receipt-${invoice.invoiceNumber}-${Date.now()}.pdf`;
        const { url } = await storagePut(receiptKey, receiptBuffer, "application/pdf");
        receiptUrl = url;
        if (newPayment) {
          await updatePayment(newPayment.id, { receiptUrl: url, receiptKey });
        }
        await updateInvoice(input.invoiceId, { receiptUrl: url, receiptKey });
      } catch (err) {
        console.error("[Receipt] Failed to generate receipt:", err);
      }

      // Send receipt email using the rich template
      if (parent.email) {
        try {
          const lang = (parent.preferredLanguage ?? "en") as "en" | "es";

          // Fetch saved receipt template
          const db = await getDb();
          let headerText: string | undefined;
          let footerText: string | undefined;
          if (db) {
            const templates = await db
              .select()
              .from(messageTemplates)
              .where(and(eq(messageTemplates.category, "receipt"), eq(messageTemplates.channel, "email")))
              .limit(1);
            if (templates[0]) {
              try {
                const parsed = JSON.parse(templates[0].body);
                headerText = parsed.headerText;
                footerText = parsed.footerText;
              } catch {
                footerText = templates[0].body;
              }
            }
          }

          const paymentLinks: Record<string, string> = {};
          if (parent.paypalEmail) paymentLinks.paypal = `https://paypal.me/${parent.paypalEmail}`;
          if (parent.cashAppTag) paymentLinks.cashApp = `https://cash.app/${parent.cashAppTag}`;
          if (parent.dollaTag) paymentLinks.dolla = `https://dolla.app/${parent.dollaTag}`;

          const invoiceTotal = parseFloat(invoice.totalAmount);
          const paidToDate = newPaidAmount;
          const balance = Math.max(0, invoiceTotal - paidToDate);

          const { subject, html } = buildReceiptEmail({
            parentName: `${parent.firstName} ${parent.lastName}`,
            invoiceNumber: invoice.invoiceNumber,
            paymentAmount: formatMXNAmount(input.amount),
            paymentMethod: input.method,
            paymentDate: new Date().toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
            transactionRef: input.transactionReference ?? undefined,
            invoiceTotal: formatMXNAmount(invoiceTotal),
            paidToDate: formatMXNAmount(paidToDate),
            balanceRemaining: formatMXNAmount(balance),
            receiptPdfUrl: receiptUrl,
            headerText,
            footerText,
            paymentLinks: Object.keys(paymentLinks).length > 0 ? paymentLinks : undefined,
            lang,
          });
          await sendEmail({ to: parent.email, subject, html });
        } catch (err) {
          console.error("[Email] Failed to send receipt email:", err);
        }
      }

      // Generate thank you letter if fully paid
      if (newStatus === "paid") {
        try {
          const lang = (parent.preferredLanguage ?? "en") as "en" | "es";
          const letterContent = generateThankYouLetterContent({
            parent,
            invoice,
            paymentAmount,
            language: lang,
          });
          await createThankYouLetter({
            paymentId: newPayment!.id,
            parentId: invoice.parentId,
            language: lang,
            content: letterContent,
          });
          // Send thank you email
          if (parent.email) {
            const { subject, html } = buildThankYouEmail({
              parentName: `${parent.firstName} ${parent.lastName}`,
              studentName: "your student",
              invoiceNumber: invoice.invoiceNumber,
              amount: formatMXNAmount(newPaidAmount),
              paymentDate: new Date().toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
              lang,
            });
            await sendEmail({ to: parent.email, subject, html });
          }
        } catch (err) {
          console.error("[ThankYou] Failed to generate/send letter:", err);
        }
      }

      return { success: true, receiptUrl };
    }),

  getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    return getPaymentById(input.id);
  }),

  // ── Send Receipt Email (manual trigger) ────────────────────────────────────
  sendReceipt: protectedProcedure
    .input(
      z.object({
        paymentId: z.number(),
        customMessage: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const payment = await getPaymentById(input.paymentId);
      if (!payment) throw new Error("Payment not found");
      const invoice = await getInvoiceById(payment.invoiceId);
      if (!invoice) throw new Error("Invoice not found");
      const parent = await getParentById(payment.parentId);
      if (!parent) throw new Error("Parent not found");
      if (!parent.email) throw new Error("Parent has no email address on file");

      const lang = (parent.preferredLanguage ?? "en") as "en" | "es";

      // Fetch receipt template
      const db = await getDb();
      let headerText: string | undefined;
      let footerText: string | undefined;
      if (db) {
        const templates = await db
          .select()
          .from(messageTemplates)
          .where(and(eq(messageTemplates.category, "receipt"), eq(messageTemplates.channel, "email")))
          .limit(1);
        if (templates[0]) {
          try {
            const parsed = JSON.parse(templates[0].body);
            headerText = parsed.headerText;
            footerText = parsed.footerText;
          } catch {
            footerText = templates[0].body;
          }
        }
      }

      // Resolve student name
      let studentName: string | undefined;
      if (invoice.studentId) {
        const student = await getStudentById(invoice.studentId);
        if (student) studentName = `${student.firstName} ${student.lastName}`;
      }

      const totalAmount = parseFloat(invoice.totalAmount);
      const paidAmount = parseFloat(invoice.paidAmount ?? "0");
      const balance = Math.max(0, totalAmount - paidAmount);

      const paymentLinks: Record<string, string> = {};
      if (parent.paypalEmail) paymentLinks.paypal = `https://paypal.me/${parent.paypalEmail}`;
      if (parent.cashAppTag) paymentLinks.cashApp = `https://cash.app/${parent.cashAppTag}`;
      if (parent.dollaTag) paymentLinks.dolla = `https://dolla.app/${parent.dollaTag}`;

      const { subject, html } = buildReceiptEmail({
        parentName: `${parent.firstName} ${parent.lastName}`,
        studentName,
        invoiceNumber: invoice.invoiceNumber,
        paymentAmount: formatMXNAmount(payment.amount),
        paymentMethod: payment.method,
        paymentDate: new Date(payment.paidAt).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
        transactionRef: payment.transactionReference ?? undefined,
        invoiceTotal: formatMXNAmount(totalAmount),
        paidToDate: formatMXNAmount(paidAmount),
        balanceRemaining: formatMXNAmount(balance),
        receiptPdfUrl: payment.receiptUrl ?? invoice.receiptUrl ?? undefined,
        customMessage: input.customMessage,
        headerText,
        footerText,
        paymentLinks: Object.keys(paymentLinks).length > 0 ? paymentLinks : undefined,
        lang,
      });

      const result = await sendEmail({ to: parent.email, subject, html });
      if (!result.success) throw new Error(result.error || "Failed to send receipt email");
      return { success: true, messageId: result.messageId };
    }),

  // ── Receipt Template CRUD ──────────────────────────────────────────────────
  getReceiptTemplate: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;
    const rows = await db
      .select()
      .from(messageTemplates)
      .where(and(eq(messageTemplates.category, "receipt"), eq(messageTemplates.channel, "email")))
      .limit(1);
    return rows[0] ?? null;
  }),

  upsertReceiptTemplate: protectedProcedure
    .input(
      z.object({
        subject: z.string().min(1),
        headerText: z.string(),
        footerText: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const existing = await db
        .select()
        .from(messageTemplates)
        .where(and(eq(messageTemplates.category, "receipt"), eq(messageTemplates.channel, "email")))
        .limit(1);
      const body = JSON.stringify({ headerText: input.headerText, footerText: input.footerText });
      if (existing[0]) {
        await db
          .update(messageTemplates)
          .set({ subject: input.subject, body, updatedAt: new Date() })
          .where(eq(messageTemplates.id, existing[0].id));
      } else {
        await db.insert(messageTemplates).values({
          name: "Default Receipt Template",
          channel: "email",
          language: "en",
          category: "receipt",
          subject: input.subject,
          body,
          isDefault: true,
          createdBy: ctx.user.id,
        });
      }
      return { success: true };
    }),
});
