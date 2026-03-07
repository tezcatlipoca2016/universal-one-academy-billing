import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { parentsRouter } from "./routers/parents";
import { studentsRouter } from "./routers/students";
import { invoicesRouter } from "./routers/invoices";
import { paymentsRouter } from "./routers/payments";
import { feesRouter } from "./routers/fees";
import { dashboardRouter } from "./routers/dashboard";
import { remindersRouter } from "./routers/reminders";
import { stripeRouter } from "./routers/stripe";
import { templatesRouter } from "./routers/templates";
import { scholarshipsRouter } from "./routers/scholarships";
import { teamRouter } from "./routers/team";
import { attendanceRouter } from "./routers/attendance";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  parents: parentsRouter,
  students: studentsRouter,
  invoices: invoicesRouter,
  payments: paymentsRouter,
  fees: feesRouter,
  dashboard: dashboardRouter,
  reminders: remindersRouter,
  stripe: stripeRouter,
  templates: templatesRouter,
  scholarships: scholarshipsRouter,
  team: teamRouter,
  attendance: attendanceRouter,
});

export type AppRouter = typeof appRouter;
