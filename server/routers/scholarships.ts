import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  scholarships,
  scholarshipViolations,
  students,
  parents,
} from "../../drizzle/schema";
import { eq, desc, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

// ─── Tuition Tier Config ──────────────────────────────────────────────────────
export const TUITION_BASE = 15000; // MXN per month

export const TUITION_TIERS = [
  { value: "full",            label: "Full Tuition",         labelEs: "Colegiatura Completa",  discount: 0,   amount: 15000 },
  { value: "discount_10",     label: "10% Discount",         labelEs: "Descuento 10%",          discount: 10,  amount: 13500 },
  { value: "discount_20",     label: "20% Discount",         labelEs: "Descuento 20%",          discount: 20,  amount: 12000 },
  { value: "discount_25",     label: "25% Discount",         labelEs: "Descuento 25%",          discount: 25,  amount: 11250 },
  { value: "discount_50",     label: "50% Discount",         labelEs: "Descuento 50%",          discount: 50,  amount: 7500  },
  { value: "discount_75",     label: "75% Discount",         labelEs: "Descuento 75%",          discount: 75,  amount: 3750  },
  { value: "full_scholarship",label: "Full Scholarship (100%)", labelEs: "Beca Completa (100%)", discount: 100, amount: 0     },
];

// ─── Violation Warning Templates ─────────────────────────────────────────────
const WARNING_TEMPLATES: Record<string, { en: { subject: string; body: string }; es: { subject: string; body: string } }> = {
  late_payment: {
    en: {
      subject: "Scholarship Warning: Late Payment — {{studentName}}",
      body: `Dear {{parentName}},

We are writing to inform you that your child {{studentName}}'s scholarship is at risk due to a late tuition payment recorded on {{date}}.

As a condition of the scholarship, all tuition and fees must be paid on time. This is an official warning. Please bring your account current immediately to avoid further action.

Outstanding balance: {{amount}} MXN
Due date: {{dueDate}}

If you have already made payment arrangements with our office, please disregard this notice.

Respectfully,
Universal One International Academy
"Knowledge Seekers Welcome"`,
    },
    es: {
      subject: "Advertencia de Beca: Pago Tardío — {{studentName}}",
      body: `Estimado/a {{parentName}},

Le informamos que la beca de su hijo/a {{studentName}} está en riesgo debido a un pago de colegiatura tardío registrado el {{date}}.

Como condición de la beca, todos los pagos deben realizarse puntualmente. Esta es una advertencia oficial. Por favor ponga su cuenta al corriente de inmediato para evitar medidas adicionales.

Saldo pendiente: {{amount}} MXN
Fecha límite: {{dueDate}}

Si ya realizó un acuerdo de pago con nuestra oficina, por favor ignore este aviso.

Atentamente,
Universal One International Academy
"Bienvenidos los Buscadores del Conocimiento"`,
    },
  },
  non_payment_inscription: {
    en: {
      subject: "Scholarship Warning: Unpaid Inscription Fee — {{studentName}}",
      body: `Dear {{parentName}},

This notice is to inform you that the inscription fee for {{studentName}} remains unpaid. Payment of inscription fees is a requirement for maintaining your child's scholarship.

Please settle this balance immediately to avoid scholarship review.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Advertencia de Beca: Inscripción No Pagada — {{studentName}}",
      body: `Estimado/a {{parentName}},

Este aviso es para informarle que la cuota de inscripción de {{studentName}} sigue sin pagarse. El pago de la inscripción es un requisito para mantener la beca de su hijo/a.

Por favor liquide este saldo de inmediato para evitar una revisión de la beca.

Atentamente,
Universal One International Academy`,
    },
  },
  non_payment_books: {
    en: {
      subject: "Scholarship Warning: Unpaid Book Fees — {{studentName}}",
      body: `Dear {{parentName}},

We are writing to inform you that book fees for {{studentName}} have not been paid. These fees are required as part of your scholarship agreement.

Please contact our office to arrange payment as soon as possible.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Advertencia de Beca: Cuota de Libros No Pagada — {{studentName}}",
      body: `Estimado/a {{parentName}},

Le informamos que las cuotas de libros de {{studentName}} no han sido pagadas. Estas cuotas son requeridas como parte del acuerdo de beca.

Por favor comuníquese con nuestra oficina para acordar el pago a la brevedad posible.

Atentamente,
Universal One International Academy`,
    },
  },
  excessive_tardiness: {
    en: {
      subject: "Scholarship Warning: Excessive Tardiness — {{studentName}}",
      body: `Dear {{parentName}},

We are concerned about {{studentName}}'s attendance record. Our records show a pattern of excessive tardiness that is affecting their academic progress and is a violation of scholarship conditions.

Scholarship students are expected to arrive on time to all classes. Continued tardiness may result in scholarship review or revocation.

Please speak with your child about the importance of punctuality and contact our office if there are circumstances we should be aware of.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Advertencia de Beca: Tardanzas Excesivas — {{studentName}}",
      body: `Estimado/a {{parentName}},

Estamos preocupados por el registro de asistencia de {{studentName}}. Nuestros registros muestran un patrón de tardanzas excesivas que está afectando su progreso académico y constituye una violación de las condiciones de la beca.

Los estudiantes becados deben llegar puntualmente a todas las clases. Las tardanzas continuas pueden resultar en una revisión o revocación de la beca.

Por favor hable con su hijo/a sobre la importancia de la puntualidad y contáctenos si hay circunstancias que debamos conocer.

Atentamente,
Universal One International Academy`,
    },
  },
  low_academic_production: {
    en: {
      subject: "Scholarship Warning: Academic Performance Concern — {{studentName}}",
      body: `Dear {{parentName}},

We are writing to share our concern regarding {{studentName}}'s academic performance. Scholarship recipients are expected to maintain satisfactory academic standards as a condition of their award.

Recent evaluations indicate that {{studentName}}'s academic production has fallen below the required threshold. This is an official warning that continued low performance may result in scholarship probation or revocation.

We strongly encourage you to schedule a meeting with your child's teacher to develop an improvement plan. Please contact our office within 5 business days.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Advertencia de Beca: Preocupación por Rendimiento Académico — {{studentName}}",
      body: `Estimado/a {{parentName}},

Le escribimos para compartir nuestra preocupación sobre el rendimiento académico de {{studentName}}. Los becarios deben mantener estándares académicos satisfactorios como condición de su beca.

Evaluaciones recientes indican que la producción académica de {{studentName}} ha caído por debajo del umbral requerido. Esta es una advertencia oficial de que el bajo rendimiento continuo puede resultar en probatoria o revocación de la beca.

Le recomendamos encarecidamente programar una reunión con el maestro de su hijo/a para desarrollar un plan de mejora. Por favor comuníquese con nuestra oficina dentro de los próximos 5 días hábiles.

Atentamente,
Universal One International Academy`,
    },
  },
  behavioral_issue: {
    en: {
      subject: "Scholarship Warning: Behavioral Concern — {{studentName}}",
      body: `Dear {{parentName}},

We are writing regarding a behavioral concern involving {{studentName}}. Scholarship students are held to a high standard of conduct, and maintaining positive behavior is a condition of the scholarship.

Details of the incident: {{description}}

This is an official warning. Further behavioral issues may result in scholarship review. We invite you to meet with our staff to discuss this matter.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Advertencia de Beca: Conducta Inapropiada — {{studentName}}",
      body: `Estimado/a {{parentName}},

Le escribimos en relación con una preocupación de conducta que involucra a {{studentName}}. Los estudiantes becados están sujetos a altos estándares de comportamiento, y mantener una conducta positiva es condición de la beca.

Detalles del incidente: {{description}}

Esta es una advertencia oficial. Problemas de conducta adicionales pueden resultar en una revisión de la beca. Le invitamos a reunirse con nuestro personal para discutir este asunto.

Atentamente,
Universal One International Academy`,
    },
  },
  attendance: {
    en: {
      subject: "Scholarship Warning: Attendance Issues — {{studentName}}",
      body: `Dear {{parentName}},

We are writing to inform you that {{studentName}} has accumulated absences that exceed the allowable limit for scholarship students. Regular attendance is a fundamental requirement of the scholarship agreement.

Please ensure your child attends school regularly. Continued absences may result in scholarship review.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Advertencia de Beca: Problemas de Asistencia — {{studentName}}",
      body: `Estimado/a {{parentName}},

Le informamos que {{studentName}} ha acumulado ausencias que superan el límite permitido para estudiantes becados. La asistencia regular es un requisito fundamental del acuerdo de beca.

Por favor asegúrese de que su hijo/a asista a la escuela regularmente. Las ausencias continuas pueden resultar en una revisión de la beca.

Atentamente,
Universal One International Academy`,
    },
  },
  other: {
    en: {
      subject: "Scholarship Warning Notice — {{studentName}}",
      body: `Dear {{parentName}},

We are writing to inform you of a scholarship concern regarding {{studentName}}.

Details: {{description}}

Please contact our office to discuss this matter at your earliest convenience.

Respectfully,
Universal One International Academy`,
    },
    es: {
      subject: "Aviso de Advertencia de Beca — {{studentName}}",
      body: `Estimado/a {{parentName}},

Le escribimos para informarle sobre una preocupación relacionada con la beca de {{studentName}}.

Detalles: {{description}}

Por favor comuníquese con nuestra oficina para discutir este asunto a la brevedad posible.

Atentamente,
Universal One International Academy`,
    },
  },
};

export const scholarshipsRouter = router({
  // ─── Tuition Tiers (static config) ─────────────────────────────────────────
  getTiers: protectedProcedure.query(() => {
    return TUITION_TIERS;
  }),

  // ─── List all scholarships ──────────────────────────────────────────────────
  list: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

    const rows = await db
      .select({
        scholarship: scholarships,
        student: students,
        parent: parents,
      })
      .from(scholarships)
      .leftJoin(students, eq(scholarships.studentId, students.id))
      .leftJoin(parents, eq(scholarships.parentId, parents.id))
      .orderBy(desc(scholarships.createdAt));

    return rows;
  }),

  // ─── Get one scholarship with violations ───────────────────────────────────
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [row] = await db
        .select({ scholarship: scholarships, student: students, parent: parents })
        .from(scholarships)
        .leftJoin(students, eq(scholarships.studentId, students.id))
        .leftJoin(parents, eq(scholarships.parentId, parents.id))
        .where(eq(scholarships.id, input.id))
        .limit(1);

      if (!row) throw new TRPCError({ code: "NOT_FOUND" });

      const violations = await db
        .select()
        .from(scholarshipViolations)
        .where(eq(scholarshipViolations.scholarshipId, input.id))
        .orderBy(desc(scholarshipViolations.occurredAt));

      return { ...row, violations };
    }),

  // ─── Create scholarship ─────────────────────────────────────────────────────
  create: protectedProcedure
    .input(
      z.object({
        studentId: z.number(),
        parentId: z.number(),
        name: z.string().min(1),
        tuitionTier: z.enum(["full","discount_10","discount_20","discount_25","discount_30","discount_40","discount_50","discount_60","discount_75","discount_80","discount_85","discount_90","full_scholarship","custom"]),
        discountPercent: z.number().min(0).max(100),
        monthlyAmount: z.number().min(0).optional(),
        startDate: z.string(),
        endDate: z.string().optional(),
        conditions: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [result] = await db.insert(scholarships).values({
        studentId: input.studentId,
        parentId: input.parentId,
        name: input.name,
        tuitionTier: input.tuitionTier as any,
        discountPercent: String(input.discountPercent),
        startDate: new Date(input.startDate),
        endDate: input.endDate ? new Date(input.endDate) : undefined,
        conditions: input.conditions,
        notes: input.notes,
        grantedBy: ctx.user?.id,
      });

      // Mark student as scholarship
      const monthlyTuitionAmount = input.monthlyAmount ?? (15000 * (1 - input.discountPercent / 100));
      await db.update(students)
        .set({ isScholarship: true, tuitionTier: input.tuitionTier as any, discountPercent: String(input.discountPercent), monthlyTuitionAmount: String(monthlyTuitionAmount) })
        .where(eq(students.id, input.studentId));

      return { id: (result as any).insertId };
    }),

  // ─── Update scholarship status ──────────────────────────────────────────────
  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["active", "warning", "probation", "revoked", "expired"]),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(scholarships)
        .set({ status: input.status, notes: input.notes })
        .where(eq(scholarships.id, input.id));

      return { success: true };
    }),

  // ─── Log a violation ────────────────────────────────────────────────────────
  logViolation: protectedProcedure
    .input(
      z.object({
        scholarshipId: z.number(),
        studentId: z.number(),
        parentId: z.number(),
        violationType: z.enum([
          "late_payment","non_payment_inscription","non_payment_books",
          "excessive_tardiness","low_academic_production","behavioral_issue",
          "attendance","other",
        ]),
        severity: z.enum(["minor","moderate","major","critical"]).default("minor"),
        description: z.string().min(1),
        occurredAt: z.string().optional(),
        warningEmailLanguage: z.enum(["en","es"]).default("en"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [result] = await db.insert(scholarshipViolations).values({
        scholarshipId: input.scholarshipId,
        studentId: input.studentId,
        parentId: input.parentId,
        violationType: input.violationType,
        severity: input.severity,
        description: input.description,
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
        warningEmailLanguage: input.warningEmailLanguage,
        recordedBy: ctx.user?.id,
      });

      // Auto-escalate scholarship status based on severity
      if (input.severity === "major" || input.severity === "critical") {
        const [current] = await db.select().from(scholarships).where(eq(scholarships.id, input.scholarshipId)).limit(1);
        if (current && current.status === "active") {
          await db.update(scholarships).set({ status: "warning" }).where(eq(scholarships.id, input.scholarshipId));
        } else if (current && current.status === "warning") {
          await db.update(scholarships).set({ status: "probation" }).where(eq(scholarships.id, input.scholarshipId));
        }
      }

      return { id: (result as any).insertId };
    }),

  // ─── Generate warning email content ─────────────────────────────────────────
  generateWarningEmail: protectedProcedure
    .input(
      z.object({
        violationId: z.number(),
        language: z.enum(["en","es"]),
        extraContext: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [violation] = await db
        .select({
          violation: scholarshipViolations,
          student: students,
          parent: parents,
        })
        .from(scholarshipViolations)
        .leftJoin(students, eq(scholarshipViolations.studentId, students.id))
        .leftJoin(parents, eq(scholarshipViolations.parentId, parents.id))
        .where(eq(scholarshipViolations.id, input.violationId))
        .limit(1);

      if (!violation) throw new TRPCError({ code: "NOT_FOUND" });

      const template = WARNING_TEMPLATES[violation.violation.violationType]?.[input.language];
      if (!template) throw new TRPCError({ code: "NOT_FOUND", message: "Template not found" });

      const studentName = `${violation.student?.firstName ?? ""} ${violation.student?.lastName ?? ""}`.trim();
      const parentName = `${violation.parent?.firstName ?? ""} ${violation.parent?.lastName ?? ""}`.trim();
      const date = new Date(violation.violation.occurredAt).toLocaleDateString(
        input.language === "es" ? "es-MX" : "en-US"
      );

      const replace = (str: string) =>
        str
          .replace(/\{\{studentName\}\}/g, studentName)
          .replace(/\{\{parentName\}\}/g, parentName)
          .replace(/\{\{date\}\}/g, date)
          .replace(/\{\{description\}\}/g, violation.violation.description)
          .replace(/\{\{amount\}\}/g, "")
          .replace(/\{\{dueDate\}\}/g, "");

      return {
        subject: replace(template.subject),
        body: replace(template.body),
        studentName,
        parentName,
        parentEmail: violation.parent?.email,
        parentWhatsapp: violation.parent?.whatsappNumber,
      };
    }),

  // ─── Mark warning email as sent ─────────────────────────────────────────────
  markWarningSent: protectedProcedure
    .input(
      z.object({
        violationId: z.number(),
        language: z.enum(["en","es"]),
        content: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(scholarshipViolations)
        .set({
          warningEmailSent: true,
          warningEmailSentAt: new Date(),
          warningEmailLanguage: input.language,
          warningEmailContent: input.content,
        })
        .where(eq(scholarshipViolations.id, input.violationId));

      return { success: true };
    }),

  // ─── Resolve a violation ────────────────────────────────────────────────────
  resolveViolation: protectedProcedure
    .input(
      z.object({
        violationId: z.number(),
        resolvedNotes: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(scholarshipViolations)
        .set({ resolvedAt: new Date(), resolvedNotes: input.resolvedNotes })
        .where(eq(scholarshipViolations.id, input.violationId));

      return { success: true };
    }),

  // ─── Get violation warning templates ────────────────────────────────────────
  getWarningTemplates: protectedProcedure.query(() => {
    return Object.entries(WARNING_TEMPLATES).map(([type, templates]) => ({
      type,
      en: templates.en,
      es: templates.es,
    }));
  }),
});
