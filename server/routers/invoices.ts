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
  getParentById,
  getStudentById,
} from "../db";
import { sendEmail, buildInvoiceEmail } from "../services/email";

function formatMXNAmount(amount: string | number): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(num) + " MXN";
}

const lineItemSchema = z.object({
  feeCategoryId: z.number().optional().nullable(),
  studentId: z.number().optional().nullable(), // for family invoices
  description: z.string().min(1),
  descriptionEs: z.string().optional().nullable(),
  quantity: z.number().int().min(1).default(1),
  unitPrice: z.string(),
});

const familyStudentSchema = z.object({
  studentId: z.number(),
  studentName: z.string(),
  lineItems: z.array(z.object({
    feeCategoryId: z.number().optional().nullable(),
    description: z.string().min(1),
    descriptionEs: z.string().optional().nullable(),
    quantity: z.number().int().min(1).default(1),
    unitPrice: z.string(),
  })).min(1),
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
          changedByName: ctx.user.name ?? ctx.user.email ?? "Unknown",
          eventType: "status_change",
        });

        // Auto-send rich invoice receipt when marked as Paid
        if (input.data.status === "paid") {
          try {
            const parent = await getParentById(existing.parentId);
            if (parent?.email) {
              const lang = (parent.preferredLanguage ?? "en") as "en" | "es";
              const lineItems = await getLineItemsByInvoice(input.id);
              let studentName: string | undefined;
              if (existing.studentId) {
                const student = await getStudentById(existing.studentId);
                if (student) studentName = `${student.firstName} ${student.lastName}`;
              }
              const totalAmount = parseFloat(existing.totalAmount);
              const paidAmount = parseFloat(existing.paidAmount ?? "0");
              const { subject, html } = buildInvoiceEmail({
                parentName: `${parent.firstName} ${parent.lastName}`,
                studentName,
                invoiceNumber: existing.invoiceNumber,
                totalAmount: formatMXNAmount(totalAmount),
                paidAmount: formatMXNAmount(paidAmount),
                balance: formatMXNAmount(0),
                dueDate: new Date(existing.dueDate).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
                issuedDate: new Date(existing.issuedDate).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
                periodLabel: existing.periodLabel ?? undefined,
                lineItems: lineItems.map((item) => ({
                  description: lang === "es" && item.descriptionEs ? item.descriptionEs : item.description,
                  quantity: item.quantity,
                  unitPrice: formatMXNAmount(item.unitPrice),
                  totalPrice: formatMXNAmount(item.totalPrice),
                })),
                lang,
              });
              const paidSubject = lang === "es" ? `✅ Factura Pagada — ${existing.invoiceNumber}` : `✅ Invoice Paid — ${existing.invoiceNumber}`;
              await sendEmail({ to: parent.email, subject: paidSubject, html });
            }
          } catch (err) {
            console.error("[Email] Failed to send paid receipt:", err);
          }
        }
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

  createFamilyInvoice: protectedProcedure
    .input(z.object({
      parentId: z.number(),
      dueDate: z.date(),
      periodLabel: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
      students: z.array(familyStudentSchema).min(1),
    }))
    .mutation(async ({ input }) => {
      const invoiceNumber = await generateInvoiceNumber();

      // Flatten all line items to compute total
      const totalAmount = input.students.reduce((sum, student) => {
        return sum + student.lineItems.reduce((s, item) => {
          return s + parseFloat(item.unitPrice) * item.quantity;
        }, 0);
      }, 0);

      // Create one invoice with no studentId (family-level)
      await createInvoice({
        invoiceNumber,
        parentId: input.parentId,
        studentId: null,
        totalAmount: totalAmount.toFixed(2),
        paidAmount: "0",
        dueDate: input.dueDate,
        periodLabel: input.periodLabel,
        notes: input.notes,
        status: "pending",
      });

      const allInvoices = await getAllInvoices();
      const newInvoice = allInvoices.find((inv) => inv.invoiceNumber === invoiceNumber);
      if (!newInvoice) throw new Error("Failed to create family invoice");

      // Create line items tagged with each student
      for (const student of input.students) {
        for (const item of student.lineItems) {
          await createLineItem({
            invoiceId: newInvoice.id,
            feeCategoryId: item.feeCategoryId,
            studentId: student.studentId,
            description: item.description,
            descriptionEs: item.descriptionEs,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: (parseFloat(item.unitPrice) * item.quantity).toFixed(2),
          });
        }
      }

      // Schedule reminders for the family invoice
      await scheduleRemindersForInvoice(newInvoice.id, input.parentId, input.dueDate);

      return { success: true, invoiceId: newInvoice.id, invoiceNumber };
    }),

  sendInvoiceEmail: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const invoice = await getInvoiceById(input.id);
      if (!invoice) throw new Error("Invoice not found");
      const parent = await getParentById(invoice.parentId);
      if (!parent) throw new Error("Parent not found");
      if (!parent.email) throw new Error("Parent has no email address on file");

      const lineItems = await getLineItemsByInvoice(input.id);
      const lang = (parent.preferredLanguage ?? "en") as "en" | "es";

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

      // Detect family invoice: no studentId on invoice, but line items may have per-child studentIds
      const isFamilyInvoice = !invoice.studentId && lineItems.some((item) => (item as any).studentId);
      let childSections: Array<{ studentName: string; subtotal: string; lineItems: any[] }> | undefined;

      if (isFamilyInvoice) {
        // Group line items by studentId
        const studentMap = new Map<number, { name: string; items: typeof lineItems }>();
        for (const item of lineItems) {
          const sid = (item as any).studentId as number | null;
          if (!sid) continue;
          if (!studentMap.has(sid)) {
            const student = await getStudentById(sid);
            studentMap.set(sid, { name: student ? `${student.firstName} ${student.lastName}` : `Student #${sid}`, items: [] });
          }
          studentMap.get(sid)!.items.push(item);
        }
        childSections = Array.from(studentMap.values()).map(({ name, items }) => ({
          studentName: name,
          subtotal: formatMXNAmount(items.reduce((s, i) => s + parseFloat(i.totalPrice), 0)),
          lineItems: items.map((item) => ({
            description: lang === "es" && item.descriptionEs ? item.descriptionEs : item.description,
            quantity: item.quantity,
            unitPrice: formatMXNAmount(item.unitPrice),
            totalPrice: formatMXNAmount(item.totalPrice),
          })),
        }));
      }

      const { subject, html } = buildInvoiceEmail({
        parentName: `${parent.firstName} ${parent.lastName}`,
        studentName: isFamilyInvoice ? undefined : studentName,
        invoiceNumber: invoice.invoiceNumber,
        totalAmount: formatMXNAmount(totalAmount),
        paidAmount: formatMXNAmount(paidAmount),
        balance: formatMXNAmount(balance),
        dueDate: new Date(invoice.dueDate).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
        issuedDate: new Date(invoice.issuedDate).toLocaleDateString(lang === "es" ? "es-MX" : "en-US"),
        periodLabel: invoice.periodLabel ?? undefined,
        lineItems: isFamilyInvoice ? [] : lineItems.map((item) => ({
          description: lang === "es" && item.descriptionEs ? item.descriptionEs : item.description,
          quantity: item.quantity,
          unitPrice: formatMXNAmount(item.unitPrice),
          totalPrice: formatMXNAmount(item.totalPrice),
        })),
        childSections: isFamilyInvoice ? childSections : undefined,
        paymentLinks: Object.keys(paymentLinks).length > 0 ? paymentLinks : undefined,
        lang,
      });

      const result = await sendEmail({ to: parent.email, subject, html });
      if (!result.success) throw new Error(result.error || "Failed to send email");
      return { success: true, messageId: result.messageId };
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
      changedByName: ctx.user.name ?? ctx.user.email ?? "Unknown",
    });
    await updateInvoice(input.id, { status: "cancelled" });
    return { success: true };
  }),
});
