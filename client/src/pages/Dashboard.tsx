import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { trpc } from "@/lib/trpc";
import { formatMXN, formatMXNCompact, formatMXNShort } from "@/lib/currency";
import { useAuth } from "@/_core/hooks/useAuth";
import { ProtectedAmount } from "@/components/ProtectedAmount";
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  GraduationCap,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocation } from "wouter";
import { StatusBadge } from "@/components/StatusBadge";

export default function Dashboard() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const role = (user?.role as string) ?? "user";
  const isStaff = role === "staff";

  const { data: summary, isLoading: summaryLoading } = trpc.dashboard.summary.useQuery();
  const { data: quarterly, isLoading: quarterlyLoading } = trpc.dashboard.quarterlyProjections.useQuery(undefined, {
    enabled: !isStaff, // Staff cannot see financial projections
  });
  const { data: trend, isLoading: trendLoading } = trpc.dashboard.monthlyTrend.useQuery(undefined, {
    enabled: !isStaff, // Staff cannot see payment trends
  });
  const { data: recent } = trpc.dashboard.recentActivity.useQuery();
  const { data: estimatedTuition } = trpc.dashboard.estimatedTuition.useQuery(undefined, {
    enabled: !isStaff, // Staff cannot see estimated tuition
  });

  // Staff can only see non-financial summary cards
  const summaryCards = isStaff
    ? [
        {
          title: t("dashboard.totalParents"),
          value: summary?.totalParents ?? 0,
          icon: Users,
          color: "text-blue-600",
          bg: "bg-blue-50",
        },
        {
          title: t("dashboard.totalStudents"),
          value: summary?.totalStudents ?? 0,
          icon: GraduationCap,
          color: "text-indigo-600",
          bg: "bg-indigo-50",
        },
        {
          title: t("dashboard.overdueAccounts"),
          value: summary?.overdueCount ?? 0,
          icon: AlertTriangle,
          color: "text-red-600",
          bg: "bg-red-50",
          highlight: (summary?.overdueCount ?? 0) > 0,
        },
      ]
    : [
        {
          title: t("dashboard.totalParents"),
          value: summary?.totalParents ?? 0,
          icon: Users,
          color: "text-blue-600",
          bg: "bg-blue-50",
        },
        {
          title: t("dashboard.totalStudents"),
          value: summary?.totalStudents ?? 0,
          icon: GraduationCap,
          color: "text-indigo-600",
          bg: "bg-indigo-50",
        },
        {
          title: t("dashboard.overdueAccounts"),
          value: summary?.overdueCount ?? 0,
          icon: AlertTriangle,
          color: "text-red-600",
          bg: "bg-red-50",
          highlight: (summary?.overdueCount ?? 0) > 0,
        },
        {
          title: t("dashboard.totalOutstanding"),
          value: formatMXN(summary?.totalOutstanding ?? 0),
          icon: DollarSign,
          color: "text-orange-600",
          bg: "bg-orange-50",
          protected: true,
        },
        {
          title: t("dashboard.totalCollected"),
          value: formatMXN(summary?.totalCollected ?? 0),
          icon: TrendingUp,
          color: "text-green-600",
          bg: "bg-green-50",
          protected: true,
        },
      ];

  const trendChartData = (trend ?? []).map((item: any) => ({
    month: item.month,
    total: parseFloat(item.total ?? "0"),
    count: item.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t("dashboard.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Uni1 Billing App</p>
        </div>
        <Button onClick={() => setLocation("/invoices")} className="gap-2">
          <span>Create Invoice</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Estimated Monthly Tuition Tally — Hidden from Staff */}
      {!isStaff && estimatedTuition && (
        <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="p-3 rounded-xl bg-emerald-100">
              <TrendingUp className="h-6 w-6 text-emerald-700" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Estimated Monthly Tuition Income</p>
              <div className="text-3xl font-bold text-emerald-900">
                <ProtectedAmount value={formatMXN(estimatedTuition.total)} size="lg" />
              </div>
              <p className="text-xs text-emerald-600 mt-0.5">
                Based on {estimatedTuition.activeCount} active students · pending offers not included
              </p>
            </div>
          </div>
          {estimatedTuition.breakdown.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {estimatedTuition.breakdown.map((b: { tier: string; count: number; subtotal: number }) => (
                <div key={b.tier} className="text-xs bg-white/70 border border-emerald-200 rounded-lg px-3 py-1.5 text-center">
                  <p className="font-semibold text-emerald-800 capitalize">{b.tier.replace(/_/g, " ")}</p>
                  <p className="text-emerald-600">
                    {b.count} · <ProtectedAmount value={formatMXNCompact(b.subtotal)} size="sm" />
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className={`grid ${isStaff ? "grid-cols-3" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-5"} gap-4`}>
        {summaryCards.map((card: any) => (
          <Card
            key={card.title}
            className={`border ${card.highlight ? "border-red-200 bg-red-50/30" : ""}`}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium leading-tight">{card.title}</p>
                  <p className={`text-xl font-bold ${card.highlight ? "text-red-600 debt-indicator" : "text-foreground"}`}>
                    {summaryLoading ? "—" : card.protected ? <ProtectedAmount value={card.value} size="lg" /> : card.value}
                  </p>
                </div>
                <div className={`p-2 rounded-lg ${card.bg}`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts — Hidden from Staff */}
      {!isStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quarterly Projections */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t("dashboard.quarterlyProjections")}</CardTitle>
            </CardHeader>
            <CardContent>
              {quarterlyLoading ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={quarterly ?? []} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="quarter" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatMXNCompact(v as number)} />
                    <Tooltip
                      formatter={(value: number) => [`$${value.toLocaleString()}`, ""]}
                      contentStyle={{ fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="expected" name={t("dashboard.expected")} fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="collected" name={t("dashboard.collected")} fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="outstanding" name={t("dashboard.outstanding")} fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Monthly Trend */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t("dashboard.paymentTrend")}</CardTitle>
            </CardHeader>
            <CardContent>
              {trendLoading ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
              ) : trendChartData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No payment data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={trendChartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatMXNCompact(v as number)} />
                    <Tooltip
                      formatter={(value: number) => [formatMXNShort(value), "Collected"]}
                      contentStyle={{ fontSize: 12 }}
                    />
                    <Bar dataKey="total" name="Collected" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Overdue Parents */}
      {(recent?.overdueParents?.length ?? 0) > 0 && (
        <Card className="border-red-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base text-red-700 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                {t("dashboard.overdueParents")}
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setLocation("/parents")} className="text-xs">
                View All <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recent?.overdueParents?.slice(0, 5).map((parent: any) => (
                <div
                  key={parent.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-red-50/50 border border-red-100 cursor-pointer hover:bg-red-50 transition-colors"
                  onClick={() => setLocation(`/parents/${parent.id}`)}
                >
                  <div>
                    <p className="font-medium text-sm text-foreground">{parent.firstName} {parent.lastName}</p>
                    <p className="text-xs text-muted-foreground">{parent.email}</p>
                  </div>
                  <StatusBadge status={parent.accountStatus} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Invoices — Staff can see invoice numbers and status, but not amounts */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{t("dashboard.recentActivity")}</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/invoices")} className="text-xs">
              View All <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {(recent?.recentInvoices?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">{t("common.noData")}</p>
          ) : (
            <div className="space-y-2">
              {recent?.recentInvoices?.map((inv: any) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 cursor-pointer transition-colors"
                  onClick={() => setLocation(`/invoices/${inv.id}`)}
                >
                  <div>
                    <p className="font-medium text-sm">{inv.invoiceNumber}</p>
                    <p className="text-xs text-muted-foreground">{inv.periodLabel ?? "—"} · Due {new Date(inv.dueDate).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {!isStaff && (
                      <span className="text-sm font-semibold">
                        <ProtectedAmount value={formatMXNShort(inv.totalAmount)} />
                      </span>
                    )}
                    <StatusBadge status={inv.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
