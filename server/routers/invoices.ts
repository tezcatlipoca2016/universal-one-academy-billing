import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getAllInvoices,
  getInvoiceById,
  getInvoicesByParent,
  createInvoice,
  updateInvoice,
  getLineItemsByInvoice,
  createLineItem,
  deleteLineItemsByInvoice,
  getStatusHistory,
  createStatusHistory,
  generateInvoiceNumber,
  getRemindersByInvoice,
  getPaymentsByInvoice,
  scheduleRemindersForInvoice,
} from "../db";

const lineItemSchema = z.object({
  feeCategoryId: z.number().optional().nullable(),
  description: z.string().min(1),
  descriptionEs: z.string().optional().nullable(),
  quantity: z.number().int().min(1).default(1),
  unitPrice: z.string(),
});

export const invoicesRouter = router({
  list: protectedProcedure.query(async () => {
    const all = await getAllInvoices();
    return all;
  }),

  listByParent: protectedProcedure
    .input(z.object({ parentId: z.number() }))
    .query(async ({ input }) => {
      return getInvoicesByParent(input.parentId);
    }),

  getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const invoice = await getInvoiceById(input.id);
    if (!invoice) throw new Error("Invoice not found");
    const [lineItems, payments, reminders, history] = await Promise.all([
      getLineItemsByInvoice(input.id),
      getPaymentsByInvoice(input.id),
      getRemindersByInvoice(input.id),
      getStatusHistory("invoice", input.id),
    ]);
    return { invoice, lineItems, payments, reminders, history };
  }),

  create: protectedProcedure
    .input(z.object({
      parentId: z.number(),
      studentId: z.number().optional().nullable(),
      dueDate: z.date(),
      periodLabel: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
      lineItems: z.array(lineItemSchema).min(1),
    }))
    .mutation(async ({ input }) => {
      const invoiceNumber = await generateInvoiceNumber();
      const totalAmount = input.lineItems.reduce((sum, item) => {
        return sum + parseFloat(item.unitPrice) * item.quantity;
      }, 0);

      await createInvoice({
        invoiceNumber,
        parentId: input.parentId,
        studentId: input.studentId,
        totalAmount: totalAmount.toFixed(2),
        paidAmount: "0",
        dueDate: input.dueDate,
        periodLabel: input.periodLabel,
        notes: input.notes,
        status: "pending",
      });

      // Get the newly created invoice
      const allInvoices = await getAllInvoices();
      const newInvoice = allInvoices.find((inv) => inv.invoiceNumber === invoiceNumber);
      if (!newInvoice) throw new Error("Failed to create invoice");

      // Create line items
      for (const item of input.lineItems) {
        await createLineItem({
          invoiceId: newInvoice.id,
          feeCategoryId: item.feeCategoryId,
          description: item.description,
          descriptionEs: item.descriptionEs,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: (parseFloat(item.unitPrice) * item.quantity).toFixed(2),
        });
      }

      // Schedule reminders
      await scheduleRemindersForInvoice(newInvoice.id, input.parentId, input.dueDate);

      return { success: true, invoiceId: newInvoice.id, invoiceNumber };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      data: z.object({
        dueDate: z.date().optional(),
        periodLabel: z.string().optional().nullable(),
        notes: z.string().optional().nullable(),
        status: z.enum(["draft", "pending", "partial", "paid", "overdue", "escalated", "cancelled"]).optional(),
        lineItems: z.array(lineItemSchema).optional(),
      }),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getInvoiceById(input.id);
      if (!existing) throw new Error("Invoice not found");

      if (input.data.status && input.data.status !== existing.status) {
        await createStatusHistory({
          entityType: "invoice",
          entityId: input.id,
          fromStatus: existing.status,
          toStatus: input.data.status,
          changedBy: ctx.user.id,
        });
      }

      const { lineItems, ...invoiceData } = input.data;

      if (lineItems) {
        await deleteLineItemsByInvoice(input.id);
        const totalAmount = lineItems.reduce((sum, item) => {
          return sum + parseFloat(item.unitPrice) * item.quantity;
        }, 0);
        for (const item of lineItems) {
          await createLineItem({
            invoiceId: input.id,
            feeCategoryId: item.feeCategoryId,
            description: item.description,
            descriptionEs: item.descriptionEs,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: (parseFloat(item.unitPrice) * item.quantity).toFixed(2),
          });
        }
        await updateInvoice(input.id, { ...invoiceData as any, totalAmount: totalAmount.toFixed(2) });
      } else {
        await updateInvoice(input.id, invoiceData as any);
      }

      return { success: true };
    }),

  cancel: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input, ctx }) => {
    const existing = await getInvoiceById(input.id);
    if (!existing) throw new Error("Invoice not found");
    await createStatusHistory({
      entityType: "invoice",
      entityId: input.id,
      fromStatus: existing.status,
      toStatus: "cancelled",
      changedBy: ctx.user.id,
    });
    await updateInvoice(input.id, { status: "cancelled" });
    return { success: true };
  }),
});
