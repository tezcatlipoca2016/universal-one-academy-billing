import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { sendEmail } from "../services/email";
import {
  getAllParents,
  getParentById,
  createParent,
  updateParent,
  deleteParent,
  getNotesByParent,
  createParentNote,
  deleteParentNote,
  getStatusHistory,
  createStatusHistory,
  getStudentsByParent,
  getInvoicesByParent,
  getPaymentsByParent,
  getThankYouLettersByParent,
  getActivityByParent,
} from "../db";

const parentSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  whatsappNumber: z.string().optional().nullable(),
  preferredLanguage: z.enum(["en", "es"]).default("en"),
  preferredContact: z.enum(["email", "whatsapp", "both"]).default("both"),
  paypalEmail: z.string().optional().nullable(),
  cashAppTag: z.string().optional().nullable(),
  dollaTag: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  bankAccountLast4: z.string().optional().nullable(),
  bankRoutingNumber: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const parentsRouter = router({
  list: protectedProcedure.query(async () => {
    return getAllParents();
  }),

  getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const parent = await getParentById(input.id);
    if (!parent) throw new Error("Parent not found");
    const [students, invoices, payments, notes, history, letters] = await Promise.all([
      getStudentsByParent(input.id),
      getInvoicesByParent(input.id),
      getPaymentsByParent(input.id),
      getNotesByParent(input.id),
      getStatusHistory("parent", input.id),
      getThankYouLettersByParent(input.id),
    ]);
    return { parent, students, invoices, payments, notes, history, letters };
  }),

  create: protectedProcedure.input(parentSchema).mutation(async ({ input }) => {
    await createParent({
      ...input,
      accountStatus: "active",
    });
    return { success: true };
  }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      data: parentSchema.partial().extend({
        accountStatus: z.enum(["active", "overdue", "suspended", "online_only"]).optional(),
      }),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getParentById(input.id);
      if (!existing) throw new Error("Parent not found");

      if (input.data.accountStatus !== undefined && input.data.accountStatus !== existing.accountStatus) {
        await createStatusHistory({
          entityType: "parent",
          entityId: input.id,
          fromStatus: existing.accountStatus,
          toStatus: input.data.accountStatus,
          changedBy: ctx.user.id,
        });
      }

      await updateParent(input.id, input.data as any);
      return { success: true };
    }),

  delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await deleteParent(input.id);
    return { success: true };
  }),

  addNote: protectedProcedure
    .input(z.object({ parentId: z.number(), content: z.string().min(1), invoiceId: z.number().optional() }))
    .mutation(async ({ input, ctx }) => {
      await createParentNote({
        parentId: input.parentId,
        content: input.content,
        invoiceId: input.invoiceId,
        createdBy: ctx.user.id,
      });
      return { success: true };
    }),

  deleteNote: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await deleteParentNote(input.id);
    return { success: true };
  }),

  getNotes: protectedProcedure.input(z.object({ parentId: z.number() })).query(async ({ input }) => {
    return getNotesByParent(input.parentId);
  }),

  getStatusHistory: protectedProcedure.input(z.object({ parentId: z.number() })).query(async ({ input }) => {
    return getStatusHistory("parent", input.parentId);
  }),

  sendEmail: protectedProcedure
    .input(z.object({
      parentId: z.number(),
      subject: z.string().min(1),
      body: z.string().min(1),
    }))
    .mutation(async ({ input }) => {
      const parent = await getParentById(input.parentId);
      if (!parent) throw new Error("Parent not found");
      if (!parent.email) throw new Error("Parent has no email address on file");
      const result = await sendEmail({
        to: parent.email,
        subject: input.subject,
        html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#333;">${input.body.replace(/\n/g, "<br/>")}</div>`,
      });
      if (!result.success) throw new Error(result.error || "Failed to send email");
      return { success: true, messageId: result.messageId };
    }),

  getActivity: protectedProcedure
    .input(z.object({ parentId: z.number() }))
    .query(async ({ input }) => {
      return getActivityByParent(input.parentId);
    }),
});
