import { z } from "zod";
import Stripe from "stripe";
import { protectedProcedure, router } from "../_core/trpc";
import { getInvoiceById, getParentById, updateInvoice, createPayment, scheduleRemindersForInvoice } from "../db";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  apiVersion: "2026-01-28.clover",
});

export const stripeRouter = router({
  createCheckoutSession: protectedProcedure
    .input(
      z.object({
        invoiceId: z.number(),
        origin: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const invoice = await getInvoiceById(input.invoiceId);
      if (!invoice) throw new Error("Invoice not found");
      if (invoice.status === "paid" || invoice.status === "cancelled") {
        throw new Error("Invoice is already paid or cancelled");
      }

      const parent = await getParentById(invoice.parentId);
      const balance = parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount ?? "0");
      if (balance <= 0) throw new Error("No balance due on this invoice");

      const amountCents = Math.round(balance * 100);
      if (amountCents < 50) throw new Error("Minimum payment amount is $0.50");

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        customer_email: parent?.email ?? ctx.user?.email ?? undefined,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `Invoice ${invoice.invoiceNumber}`,
                description: invoice.periodLabel ?? `Due ${new Date(invoice.dueDate).toLocaleDateString()}`,
              },
              unit_amount: amountCents,
            },
            quantity: 1,
          },
        ],
        metadata: {
          invoiceId: invoice.id.toString(),
          parentId: invoice.parentId.toString(),
          invoiceNumber: invoice.invoiceNumber,
        },
        client_reference_id: invoice.id.toString(),
        success_url: `${input.origin}/invoices/${invoice.id}?payment=success`,
        cancel_url: `${input.origin}/invoices/${invoice.id}?payment=cancelled`,
        allow_promotion_codes: true,
      });

      // Save session ID to invoice
      await updateInvoice(invoice.id, { stripeSessionId: session.id });

      return { checkoutUrl: session.url };
    }),
});
