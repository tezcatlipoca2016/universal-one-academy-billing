import { protectedProcedure, router } from "../_core/trpc";
import {
  getDashboardSummary,
  getQuarterlyProjections,
  getMonthlyPaymentTrend,
  getOverdueInvoices,
  getAllInvoices,
  getAllParents,
  getFeeBreakdown,
} from "../db";

export const dashboardRouter = router({
  summary: protectedProcedure.query(async () => {
    return getDashboardSummary();
  }),

  quarterlyProjections: protectedProcedure.query(async () => {
    return getQuarterlyProjections();
  }),

  monthlyTrend: protectedProcedure.query(async () => {
    return getMonthlyPaymentTrend();
  }),

  overdueInvoices: protectedProcedure.query(async () => {
    return getOverdueInvoices();
  }),

  feeBreakdown: protectedProcedure.query(async () => {
    return getFeeBreakdown();
  }),

  recentActivity: protectedProcedure.query(async () => {
    const [invoices, parents] = await Promise.all([
      getAllInvoices(),
      getAllParents(),
    ]);
    // Return last 10 invoices
    return {
      recentInvoices: invoices.slice(0, 10),
      overdueParents: parents.filter((p) => p.accountStatus === "overdue" || p.accountStatus === "online_only"),
    };
  }),
});
