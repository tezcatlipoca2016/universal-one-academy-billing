import { z } from "zod";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { attendance, students, parents } from "../../drizzle/schema";

export const attendanceRouter = router({
  // Get attendance for a specific month (YYYY-MM)
  getByMonth: protectedProcedure
    .input(z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/), // YYYY-MM
      studentId: z.number().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const startDate = `${input.month}-01`;
      const endDate = `${input.month}-31`;

      let query = db
        .select({
          id: attendance.id,
          studentId: attendance.studentId,
          parentId: attendance.parentId,
          date: attendance.date,
          status: attendance.status,
          notes: attendance.notes,
          notificationSent: attendance.notificationSent,
          notificationSentAt: attendance.notificationSentAt,
          recordedBy: attendance.recordedBy,
          createdAt: attendance.createdAt,
          studentFirstName: students.firstName,
          studentLastName: students.lastName,
          studentGrade: students.grade,
          parentFirstName: parents.firstName,
          parentLastName: parents.lastName,
        })
        .from(attendance)
        .leftJoin(students, eq(attendance.studentId, students.id))
        .leftJoin(parents, eq(attendance.parentId, parents.id))
        .where(
          and(
            gte(attendance.date, startDate),
            lte(attendance.date, endDate),
            ...(input.studentId ? [eq(attendance.studentId, input.studentId)] : [])
          )
        )
        .orderBy(attendance.date, attendance.studentId);

      return query;
    }),

  // Get attendance summary per student for a month
  getMonthlySummary: protectedProcedure
    .input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const startDate = `${input.month}-01`;
      const endDate = `${input.month}-31`;

      const rows = await db
        .select({
          studentId: attendance.studentId,
          studentFirstName: students.firstName,
          studentLastName: students.lastName,
          studentGrade: students.grade,
          parentId: attendance.parentId,
          parentFirstName: parents.firstName,
          parentLastName: parents.lastName,
          status: attendance.status,
          count: sql<number>`COUNT(*)`,
        })
        .from(attendance)
        .leftJoin(students, eq(attendance.studentId, students.id))
        .leftJoin(parents, eq(attendance.parentId, parents.id))
        .where(and(gte(attendance.date, startDate), lte(attendance.date, endDate)))
        .groupBy(attendance.studentId, attendance.status, students.firstName, students.lastName, students.grade, attendance.parentId, parents.firstName, parents.lastName);

      // Pivot into per-student summary
      const summaryMap: Record<number, any> = {};
      for (const row of rows) {
        if (!summaryMap[row.studentId]) {
          summaryMap[row.studentId] = {
            studentId: row.studentId,
            studentName: `${row.studentFirstName} ${row.studentLastName}`,
            grade: row.studentGrade,
            parentId: row.parentId,
            parentName: `${row.parentFirstName} ${row.parentLastName}`,
            present: 0, absent: 0, tardy: 0, excused: 0, holiday: 0,
          };
        }
        summaryMap[row.studentId][row.status] = Number(row.count);
      }
      return Object.values(summaryMap);
    }),

  // Mark or update attendance for a student on a date
  markAttendance: protectedProcedure
    .input(z.object({
      studentId: z.number(),
      parentId: z.number(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      status: z.enum(["present", "absent", "tardy", "excused", "holiday"]),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      // Upsert: update if exists, insert if not
      const existing = await db
        .select()
        .from(attendance)
        .where(and(eq(attendance.studentId, input.studentId), eq(attendance.date, input.date)))
        .limit(1);

      if (existing.length > 0) {
        await db.update(attendance).set({
          status: input.status,
          notes: input.notes ?? null,
          recordedBy: ctx.user.id,
        }).where(eq(attendance.id, existing[0].id));
        return { id: existing[0].id, updated: true };
      } else {
        const [result] = await db.insert(attendance).values({
          studentId: input.studentId,
          parentId: input.parentId,
          date: input.date,
          status: input.status,
          notes: input.notes ?? null,
          recordedBy: ctx.user.id,
        });
        return { id: (result as any).insertId, updated: false };
      }
    }),

  // Bulk mark attendance for multiple students on a date
  bulkMark: protectedProcedure
    .input(z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      records: z.array(z.object({
        studentId: z.number(),
        parentId: z.number(),
        status: z.enum(["present", "absent", "tardy", "excused", "holiday"]),
        notes: z.string().optional(),
      })),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      let updated = 0;
      let inserted = 0;

      for (const rec of input.records) {
        const existing = await db
          .select({ id: attendance.id })
          .from(attendance)
          .where(and(eq(attendance.studentId, rec.studentId), eq(attendance.date, input.date)))
          .limit(1);

        if (existing.length > 0) {
          await db.update(attendance).set({
            status: rec.status,
            notes: rec.notes ?? null,
            recordedBy: ctx.user.id,
          }).where(eq(attendance.id, existing[0].id));
          updated++;
        } else {
          await db.insert(attendance).values({
            studentId: rec.studentId,
            parentId: rec.parentId,
            date: input.date,
            status: rec.status,
            notes: rec.notes ?? null,
            recordedBy: ctx.user.id,
          });
          inserted++;
        }
      }

      return { updated, inserted, total: input.records.length };
    }),

  // Mark notification as sent for an attendance record
  markNotificationSent: protectedProcedure
    .input(z.object({
      attendanceId: z.number(),
      channel: z.enum(["email", "whatsapp", "both"]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(attendance).set({
        notificationSent: true,
        notificationSentAt: new Date(),
        notificationChannel: input.channel,
      }).where(eq(attendance.id, input.attendanceId));

      return { success: true };
    }),

  // Get students with high absence count in a month (for alerts)
  getAbsenceAlerts: protectedProcedure
    .input(z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/),
      threshold: z.number().default(3),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const startDate = `${input.month}-01`;
      const endDate = `${input.month}-31`;

      const rows = await db
        .select({
          studentId: attendance.studentId,
          studentFirstName: students.firstName,
          studentLastName: students.lastName,
          studentGrade: students.grade,
          parentId: attendance.parentId,
          parentFirstName: parents.firstName,
          parentLastName: parents.lastName,
          parentEmail: parents.email,
          parentWhatsapp: parents.whatsappNumber,
          absenceCount: sql<number>`COUNT(*)`,
        })
        .from(attendance)
        .leftJoin(students, eq(attendance.studentId, students.id))
        .leftJoin(parents, eq(attendance.parentId, parents.id))
        .where(
          and(
            gte(attendance.date, startDate),
            lte(attendance.date, endDate),
            eq(attendance.status, "absent")
          )
        )
        .groupBy(attendance.studentId, students.firstName, students.lastName, students.grade, attendance.parentId, parents.firstName, parents.lastName, parents.email, parents.whatsappNumber)
        .having(sql`COUNT(*) >= ${input.threshold}`);

      return rows;
    }),

  // Get recent attendance for a specific student
  getStudentHistory: protectedProcedure
    .input(z.object({
      studentId: z.number(),
      limit: z.number().default(30),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      return db
        .select()
        .from(attendance)
        .where(eq(attendance.studentId, input.studentId))
        .orderBy(desc(attendance.date))
        .limit(input.limit);
    }),
});
