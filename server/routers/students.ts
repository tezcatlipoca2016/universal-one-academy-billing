import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getStatusHistory,
  createStatusHistory,
  getOffersByStudent,
  getAllOffers,
  createStudentOffer,
  updateStudentOffer,
  deleteStudentOffer,
} from "../db";

const studentSchema = z.object({
  parentId: z.number(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  grade: z.string().optional().nullable(),
  enrollmentDate: z.date().optional().nullable(),
  notes: z.string().optional().nullable(),
  tuitionTier: z.enum(["full","discount_10","discount_20","discount_25","discount_50","discount_75","full_scholarship"]).optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  monthlyTuitionAmount: z.number().min(0).optional(),
  isScholarship: z.boolean().optional(),
});

export const studentsRouter = router({
  list: protectedProcedure.query(async () => {
    return getAllStudents();
  }),

  getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const student = await getStudentById(input.id);
    if (!student) throw new Error("Student not found");
    const history = await getStatusHistory("student", input.id);
    return { student, history };
  }),

  create: protectedProcedure.input(studentSchema).mutation(async ({ input }) => {
    await createStudent({
      parentId: input.parentId,
      firstName: input.firstName,
      lastName: input.lastName,
      grade: input.grade ?? null,
      enrollmentDate: input.enrollmentDate ?? null,
      notes: input.notes ?? null,
      status: "active",
      tuitionTier: input.tuitionTier ?? "full",
      discountPercent: input.discountPercent !== undefined ? String(input.discountPercent) : "0",
      monthlyTuitionAmount: input.monthlyTuitionAmount !== undefined ? String(input.monthlyTuitionAmount) : "15000",
      isScholarship: input.isScholarship ?? false,
    });
    return { success: true };
  }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      data: studentSchema.partial().extend({
        status: z.enum(["active", "inactive", "online_only", "suspended"]).optional(),
      }),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getStudentById(input.id);
      if (!existing) throw new Error("Student not found");

      if (input.data.status !== undefined && input.data.status !== existing.status) {
        await createStatusHistory({
          entityType: "student",
          entityId: input.id,
          fromStatus: existing.status,
          toStatus: input.data.status,
          changedBy: ctx.user.id,
        });
      }

      await updateStudent(input.id, input.data as any);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteStudent(input.id);
      return { success: true };
    }),

  // ── Offers (future-term quotes) ──────────────────────────────────────────
  listOffers: protectedProcedure
    .input(z.object({ studentId: z.number() }))
    .query(async ({ input }) => {
      return getOffersByStudent(input.studentId);
    }),

  allOffers: protectedProcedure.query(async () => {
    return getAllOffers();
  }),

  createOffer: protectedProcedure
    .input(z.object({
      studentId: z.number(),
      parentId: z.number(),
      termName: z.string().min(1),
      tuitionAmount: z.number().min(0),
      discountPercent: z.number().min(0).max(100).optional().default(0),
      notes: z.string().optional().nullable(),
    }))
    .mutation(async ({ input, ctx }) => {
      await createStudentOffer({
        studentId: input.studentId,
        parentId: input.parentId,
        termName: input.termName,
        tuitionAmount: String(input.tuitionAmount),
        discountPercent: String(input.discountPercent ?? 0),
        notes: input.notes ?? null,
        status: "pending",
        createdBy: ctx.user.id,
        createdByName: ctx.user.name ?? ctx.user.email ?? "Staff",
      });
      return { success: true };
    }),

  updateOffer: protectedProcedure
    .input(z.object({
      id: z.number(),
      termName: z.string().min(1).optional(),
      tuitionAmount: z.number().min(0).optional(),
      discountPercent: z.number().min(0).max(100).optional(),
      notes: z.string().optional().nullable(),
      status: z.enum(["pending", "accepted", "declined", "converted"]).optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      const patch: Record<string, unknown> = {};
      if (data.termName !== undefined) patch.termName = data.termName;
      if (data.tuitionAmount !== undefined) patch.tuitionAmount = String(data.tuitionAmount);
      if (data.discountPercent !== undefined) patch.discountPercent = String(data.discountPercent);
      if (data.notes !== undefined) patch.notes = data.notes;
      if (data.status !== undefined) {
        patch.status = data.status;
        if (data.status === "converted") patch.convertedAt = new Date();
      }
      await updateStudentOffer(id, patch as any);
      return { success: true };
    }),

  deleteOffer: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteStudentOffer(input.id);
      return { success: true };
    }),
});
