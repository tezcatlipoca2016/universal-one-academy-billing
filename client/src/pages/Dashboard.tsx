import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { trpc } from "@/lib/trpc";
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

  const { data: summary, isLoading: summaryLoading } = trpc.dashboard.summary.useQuery();
  const { data: quarterly, isLoading: quarterlyLoading } = trpc.dashboard.quarterlyProjections.useQuery();
  const { data: trend, isLoading: trendLoading } = trpc.dashboard.monthlyTrend.useQuery();
  const { data: recent } = trpc.dashboard.recentActivity.useQuery();

  const summaryCards = [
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
      value: `$${(summary?.totalOutstanding ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      title: t("dashboard.totalCollected"),
      value: `$${(summary?.totalCollected ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: TrendingUp,
      color: "text-green-600",
      bg: "bg-green-50",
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
          <p className="text-sm text-muted-foreground mt-0.5">Universal One International Academy</p>
        </div>
        <Button onClick={() => setLocation("/invoices")} className="gap-2">
          <span>Create Invoice</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {summaryCards.map((card) => (
          <Card
            key={card.title}
            className={`border ${card.highlight ? "border-red-200 bg-red-50/30" : ""}`}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium leading-tight">{card.title}</p>
                  <p className={`text-xl font-bold ${card.highlight ? "text-red-600 debt-indicator" : "text-foreground"}`}>
                    {summaryLoading ? "—" : card.value}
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
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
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
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    formatter={(value: number) => [`$${value.toLocaleString()}`, "Collected"]}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="total" name="Collected" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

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

      {/* Recent Invoices */}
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
                    <span className="text-sm font-semibold">${parseFloat(inv.totalAmount).toFixed(2)}</span>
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
