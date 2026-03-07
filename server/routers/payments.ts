import { z } from "zod";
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
} from "../db";
import { storagePut } from "../storage";
import { generateReceiptPDF, generateThankYouLetterContent } from "../services/documents";
import { sendEmail, buildThankYouEmail } from "../services/email";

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

      if (newStatus !== oldStatus) {
        await createStatusHistory({
          entityType: "invoice",
          entityId: input.invoiceId,
          fromStatus: oldStatus,
          toStatus: newStatus,
          changedBy: ctx.user.id,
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

      // Send receipt email to parent
      if (parent.email && receiptUrl) {
        try {
          const lang = (parent.preferredLanguage ?? "en") as "en" | "es";
          const receiptSubject = lang === "es"
            ? `Recibo de Pago — ${invoice.invoiceNumber}`
            : `Payment Receipt — ${invoice.invoiceNumber}`;
          const receiptBody = lang === "es"
            ? `<p>Estimado/a <strong>${parent.firstName} ${parent.lastName}</strong>,</p><p>Adjunto encontrará su recibo de pago por <strong>${formatMXNAmount(input.amount)}</strong> correspondiente a la factura <strong>${invoice.invoiceNumber}</strong>.</p><p>Gracias por su pago.</p>`
            : `<p>Dear <strong>${parent.firstName} ${parent.lastName}</strong>,</p><p>Please find attached your payment receipt for <strong>${formatMXNAmount(input.amount)}</strong> for invoice <strong>${invoice.invoiceNumber}</strong>.</p><p>Thank you for your payment.</p>`;
          await sendEmail({
            to: parent.email,
            subject: receiptSubject,
            html: `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;padding:24px;">${receiptBody}<p><a href="${receiptUrl}" style="display:inline-block;padding:10px 20px;background:#1e3a5f;color:#fff;border-radius:4px;text-decoration:none;">Download Receipt</a></p></body></html>`,
          });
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
});
