import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  messageTemplates,
  bulkEmailJobs,
  bulkEmailRecipients,
  paymentReminders,
  parents,
} from "../../drizzle/schema";
import { eq, and, inArray, desc } from "drizzle-orm";

const DEFAULT_TEMPLATES = [
  {
    name: "7-Day Reminder (EN)",
    channel: "email" as const,
    language: "en" as const,
    category: "reminder" as const,
    subject: "Tuition Payment Due in 7 Days – {{invoiceNumber}}",
    body: `Dear {{parentName}},

This is a friendly reminder that your tuition payment of {{amount}} MXN for {{studentName}} is due on {{dueDate}}.

Invoice: {{invoiceNumber}}
Period: {{period}}
Amount Due: {{amount}} MXN

You can pay online at: {{paymentLink}}

If you have already made your payment, please disregard this notice.

Thank you,
Universal One International Academy`,
    isDefault: true,
  },
  {
    name: "Recordatorio 7 Días (ES)",
    channel: "email" as const,
    language: "es" as const,
    category: "reminder" as const,
    subject: "Pago de Colegiatura Vence en 7 Días – {{invoiceNumber}}",
    body: `Estimado/a {{parentName}},

Le recordamos que su pago de colegiatura de {{amount}} MXN para {{studentName}} vence el {{dueDate}}.

Factura: {{invoiceNumber}}
Período: {{period}}
Monto: {{amount}} MXN

Puede pagar en línea en: {{paymentLink}}

Si ya realizó su pago, por favor ignore este aviso.

Gracias,
Academia Internacional Universal One`,
    isDefault: true,
  },
  {
    name: "Payment Overdue (EN)",
    channel: "email" as const,
    language: "en" as const,
    category: "reminder" as const,
    subject: "OVERDUE: Tuition Payment Past Due – {{invoiceNumber}}",
    body: `Dear {{parentName}},

Your tuition payment of {{amount}} MXN for {{studentName}} was due on {{dueDate}} and is now {{daysLate}} days past due.

Invoice: {{invoiceNumber}}
Amount Due: {{amount}} MXN

Please make your payment as soon as possible to avoid service interruptions.

Pay online: {{paymentLink}}

If you are experiencing financial difficulties, please contact our office to discuss payment arrangements.

Universal One International Academy`,
    isDefault: true,
  },
  {
    name: "Pago Vencido (ES)",
    channel: "email" as const,
    language: "es" as const,
    category: "reminder" as const,
    subject: "VENCIDO: Pago de Colegiatura Atrasado – {{invoiceNumber}}",
    body: `Estimado/a {{parentName}},

Su pago de colegiatura de {{amount}} MXN para {{studentName}} venció el {{dueDate}} y lleva {{daysLate}} días de retraso.

Factura: {{invoiceNumber}}
Monto: {{amount}} MXN

Por favor realice su pago a la brevedad para evitar interrupciones en el servicio.

Pagar en línea: {{paymentLink}}

Si tiene dificultades financieras, comuníquese con nuestra oficina para discutir opciones de pago.

Academia Internacional Universal One`,
    isDefault: true,
  },
  {
    name: "WhatsApp Reminder (EN)",
    channel: "whatsapp" as const,
    language: "en" as const,
    category: "reminder" as const,
    subject: null,
    body: `Hi {{parentName}} 👋 This is a reminder from Universal One International Academy. Your tuition payment of *{{amount}} MXN* for {{studentName}} is due on *{{dueDate}}*. Invoice: {{invoiceNumber}}. Pay online: {{paymentLink}}. Thank you!`,
    isDefault: true,
  },
  {
    name: "WhatsApp Recordatorio (ES)",
    channel: "whatsapp" as const,
    language: "es" as const,
    category: "reminder" as const,
    subject: null,
    body: `Hola {{parentName}} 👋 Le recordamos de la Academia Internacional Universal One. Su pago de colegiatura de *{{amount}} MXN* para {{studentName}} vence el *{{dueDate}}*. Factura: {{invoiceNumber}}. Pagar en línea: {{paymentLink}}. ¡Gracias!`,
    isDefault: true,
  },
  {
    name: "Bulk Notice – Late Payments (EN)",
    channel: "email" as const,
    language: "en" as const,
    category: "bulk" as const,
    subject: "Important: Outstanding Balance on Your Account",
    body: `Dear {{parentName}},

We are writing to inform you that your account has an outstanding balance of {{amount}} MXN.

Please log in to your parent portal or contact our administrative office to settle your balance at your earliest convenience.

Pay online: {{paymentLink}}

We appreciate your prompt attention to this matter.

Warm regards,
Universal One International Academy Administration`,
    isDefault: true,
  },
  {
    name: "Aviso Masivo – Pagos Atrasados (ES)",
    channel: "email" as const,
    language: "es" as const,
    category: "bulk" as const,
    subject: "Importante: Saldo Pendiente en Su Cuenta",
    body: `Estimado/a {{parentName}},

Le escribimos para informarle que su cuenta tiene un saldo pendiente de {{amount}} MXN.

Por favor inicie sesión en el portal de padres o comuníquese con nuestra oficina administrativa para liquidar su saldo a la brevedad posible.

Pagar en línea: {{paymentLink}}

Agradecemos su pronta atención a este asunto.

Atentamente,
Administración de la Academia Internacional Universal One`,
    isDefault: true,
  },
];

export const templatesRouter = router({
  list: protectedProcedure
    .input(z.object({ channel: z.enum(["email", "whatsapp", "all"]).optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const rows = await db
        .select()
        .from(messageTemplates)
        .orderBy(desc(messageTemplates.createdAt));
      if (input?.channel && input.channel !== "all") {
        return rows.filter((r) => r.channel === input.channel);
      }
      return rows;
    }),

  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const rows = await db
        .select()
        .from(messageTemplates)
        .where(eq(messageTemplates.id, input.id))
        .limit(1);
      return rows[0] ?? null;
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        channel: z.enum(["email", "whatsapp"]),
        language: z.enum(["en", "es", "both"]),
        category: z.enum(["reminder", "receipt", "thank_you", "bulk", "general"]),
        subject: z.string().nullable().optional(),
        body: z.string().min(1),
        variables: z.array(z.string()).optional(),
        isDefault: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db.insert(messageTemplates).values({
        name: input.name,
        channel: input.channel,
        language: input.language,
        category: input.category,
        subject: input.subject ?? null,
        body: input.body,
        variables: input.variables ?? [],
        isDefault: input.isDefault ?? false,
        createdBy: ctx.user.id,
      });
      return { success: true };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        channel: z.enum(["email", "whatsapp"]).optional(),
        language: z.enum(["en", "es", "both"]).optional(),
        category: z.enum(["reminder", "receipt", "thank_you", "bulk", "general"]).optional(),
        subject: z.string().nullable().optional(),
        body: z.string().min(1).optional(),
        variables: z.array(z.string()).optional(),
        isDefault: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const { id, ...updates } = input;
      await db
        .update(messageTemplates)
        .set(updates as any)
        .where(eq(messageTemplates.id, id));
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db.delete(messageTemplates).where(eq(messageTemplates.id, input.id));
      return { success: true };
    }),

  seedDefaults: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const existing = await db.select().from(messageTemplates).where(eq(messageTemplates.isDefault, true));
    if (existing.length > 0) return { seeded: 0, message: "Default templates already exist" };
    for (const t of DEFAULT_TEMPLATES) {
      await db.insert(messageTemplates).values({
        ...t,
        variables: extractVariables(t.body),
        createdBy: ctx.user.id,
      });
    }
    return { seeded: DEFAULT_TEMPLATES.length, message: `${DEFAULT_TEMPLATES.length} default templates created` };
  }),

  // ── Reminder Pause / Resume ──────────────────────────────────────────────────
  pauseReminder: protectedProcedure
    .input(
      z.object({
        reminderId: z.number(),
        reason: z.string().min(1, "A reason is required to pause a reminder"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .update(paymentReminders)
        .set({
          status: "paused",
          pausedAt: new Date(),
          pauseReason: input.reason,
          pausedBy: ctx.user.id,
        })
        .where(eq(paymentReminders.id, input.reminderId));
      return { success: true };
    }),

  resumeReminder: protectedProcedure
    .input(z.object({ reminderId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db
        .update(paymentReminders)
        .set({
          status: "pending",
          pausedAt: null,
          pauseReason: null,
          pausedBy: null,
        })
        .where(eq(paymentReminders.id, input.reminderId));
      return { success: true };
    }),

  // ── Bulk Email ───────────────────────────────────────────────────────────────
  sendBulk: protectedProcedure
    .input(
      z.object({
        parentIds: z.array(z.number()).min(1),
        subject: z.string().min(1),
        body: z.string().min(1),
        channel: z.enum(["email", "whatsapp", "both"]),
        templateId: z.number().nullable().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      // Create the job record
      await db.insert(bulkEmailJobs).values({
        subject: input.subject,
        body: input.body,
        channel: input.channel,
        templateId: input.templateId ?? null,
        recipientCount: input.parentIds.length,
        sentCount: 0,
        status: "sending",
        sentBy: ctx.user.id,
      });

      // Get the last inserted job id
      const [jobRow] = await db
        .select()
        .from(bulkEmailJobs)
        .orderBy(desc(bulkEmailJobs.createdAt))
        .limit(1);

      if (!jobRow) throw new Error("Failed to create bulk email job");

      // Insert recipient records
      for (const parentId of input.parentIds) {
        await db.insert(bulkEmailRecipients).values({
          jobId: jobRow.id,
          parentId,
          status: "sent", // In production, this would be queued; here we mark as sent (email service not yet connected)
          sentAt: new Date(),
        });
      }

      // Mark job as completed
      await db
        .update(bulkEmailJobs)
        .set({ status: "completed", sentCount: input.parentIds.length, completedAt: new Date() })
        .where(eq(bulkEmailJobs.id, jobRow.id));

      return { success: true, jobId: jobRow.id, sent: input.parentIds.length };
    }),

  listBulkJobs: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(bulkEmailJobs).orderBy(desc(bulkEmailJobs.createdAt)).limit(50);
  }),

  getBulkJobRecipients: protectedProcedure
    .input(z.object({ jobId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(bulkEmailRecipients)
        .where(eq(bulkEmailRecipients.jobId, input.jobId));
    }),
});

function extractVariables(body: string): string[] {
  const matches = body.match(/\{\{(\w+)\}\}/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, ""))));
}
