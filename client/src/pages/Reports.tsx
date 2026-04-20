import { useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatMXN, formatMXNShort, formatMXNCompact } from "@/lib/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { TrendingUp, DollarSign, AlertTriangle, CheckCircle } from "lucide-react";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export default function Reports() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const role = (user?.role as string) ?? "user";
  const isStaff = role === "staff";

  useEffect(() => {
    if (user && isStaff) {
      setLocation("/dashboard");
    }
  }, [user, isStaff, setLocation]);

  const { data: quarterly } = trpc.dashboard.quarterlyProjections.useQuery(undefined, { enabled: !isStaff });
  const { data: trend } = trpc.dashboard.monthlyTrend.useQuery(undefined, { enabled: !isStaff });
  const { data: summary } = trpc.dashboard.summary.useQuery(undefined, { enabled: !isStaff });
  const { data: feeBreakdown } = trpc.dashboard.feeBreakdown.useQuery(undefined, { enabled: !isStaff });

  if (isStaff) return null;

  const trendData = (trend ?? []).map((item: any) => ({
    month: item.month,
    total: parseFloat(item.total ?? "0"),
    count: item.count,
  }));

  const pieData = (feeBreakdown ?? []).map((item: any) => ({
    name: item.type,
    value: parseFloat(item.total ?? "0"),
  })).filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("reports.title")}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Financial overview and projections</p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-50 rounded-lg"><CheckCircle className="h-5 w-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Total Collected</p>
                <p className="text-lg font-bold text-green-700">{formatMXN(summary?.totalCollected ?? 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 rounded-lg"><AlertTriangle className="h-5 w-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Outstanding</p>
                <p className="text-lg font-bold text-red-700">{formatMXN(summary?.totalOutstanding ?? 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg"><DollarSign className="h-5 w-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Total Invoiced</p>
                <p className="text-lg font-bold">{formatMXN((summary?.totalCollected ?? 0) + (summary?.totalOutstanding ?? 0))}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-50 rounded-lg"><TrendingUp className="h-5 w-5 text-orange-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Overdue Accounts</p>
                <p className="text-lg font-bold text-orange-700">{summary?.overdueCount ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quarterly Projections */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("dashboard.quarterlyProjections")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={quarterly ?? []} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="quarter" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatMXNCompact(v as number)} />
              <Tooltip formatter={(value: number) => [formatMXNShort(value), ""]} contentStyle={{ fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="expected" name="Expected" fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
              <Bar dataKey="collected" name="Collected" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
              <Bar dataKey="outstanding" name="Outstanding" fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Monthly Collections</CardTitle>
          </CardHeader>
          <CardContent>
            {trendData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatMXNCompact(v as number)} />
                  <Tooltip formatter={(value: number) => [formatMXNShort(value), "Collected"]} contentStyle={{ fontSize: 12 }} />
                  <Bar dataKey="total" name="Collected" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Fee Breakdown Pie */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Revenue by Fee Type</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No payment data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {pieData.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [formatMXNShort(value), ""]} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quarterly Table */}
      {(quarterly ?? []).length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quarterly Summary Table</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 text-muted-foreground font-medium">Quarter</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">Expected</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">Collected</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">Outstanding</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">Collection Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {(quarterly ?? []).map((q: any) => {
                    const rate = q.expected > 0 ? ((q.collected / q.expected) * 100).toFixed(1) : "0";
                    return (
                      <tr key={q.quarter} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="py-2.5 px-3 font-medium">{q.quarter}</td>
                        <td className="py-2.5 px-3 text-right">{formatMXNShort(q.expected)}</td>
                        <td className="py-2.5 px-3 text-right text-green-700 font-medium">{formatMXNShort(q.collected)}</td>
                        <td className="py-2.5 px-3 text-right text-red-600">{formatMXNShort(q.outstanding)}</td>
                        <td className="py-2.5 px-3 text-right">
                          <span className={`font-medium ${parseFloat(rate) >= 80 ? "text-green-600" : parseFloat(rate) >= 50 ? "text-orange-600" : "text-red-600"}`}>
                            {rate}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
