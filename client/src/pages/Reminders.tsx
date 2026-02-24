import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Bell, Send, Clock, CheckCircle, XCircle, RefreshCw } from "lucide-react";

const REMINDER_TYPES: Record<string, { label: string; color: string }> = {
  seven_days_before: { label: "7 Days Before Due", color: "text-blue-600" },
  due_today: { label: "Due Today", color: "text-orange-600" },
  three_days_late: { label: "3 Days Late", color: "text-red-500" },
  six_days_late: { label: "6 Days Late", color: "text-red-600" },
  nine_days_late: { label: "9 Days Late", color: "text-red-700" },
  twelve_days_late: { label: "12 Days Late", color: "text-red-700" },
  fifteen_days_late: { label: "15 Days Late", color: "text-red-800" },
  eighteen_days_late: { label: "18 Days Late", color: "text-red-800" },
  twenty_one_days_late: { label: "21 Days Late", color: "text-red-900" },
  twenty_four_days_late: { label: "24 Days Late", color: "text-red-900" },
  twenty_seven_days_late: { label: "27 Days Late", color: "text-red-900" },
  thirty_days_escalation: { label: "30 Days — Escalation", color: "text-purple-700" },
  thank_you: { label: "Thank You Letter", color: "text-green-600" },
};

export default function Reminders() {
  const { t, language } = useLanguage();
  const { data: reminders = [], refetch, isLoading } = trpc.reminders.list.useQuery();

  const processMutation = trpc.reminders.processDue.useMutation({
    onSuccess: (data: any) => {
      toast.success(`Processed ${data.processed} reminders`);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const sendMutation = trpc.reminders.sendManual.useMutation({
    onSuccess: () => {
      toast.success("Reminder sent");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const pending = reminders.filter((r: any) => r.status === "pending");
  const sent = reminders.filter((r: any) => r.status === "sent");
  const failed = reminders.filter((r: any) => r.status === "failed");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("reminders.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {pending.length} pending · {sent.length} sent · {failed.length} failed
          </p>
        </div>
        <Button
          onClick={() => processMutation.mutate()}
          disabled={processMutation.isPending}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${processMutation.isPending ? "animate-spin" : ""}`} />
          Process Due Reminders
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-yellow-200 bg-yellow-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="h-8 w-8 text-yellow-600" />
            <div>
              <p className="text-2xl font-bold text-yellow-700">{pending.length}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div>
              <p className="text-2xl font-bold text-green-700">{sent.length}</p>
              <p className="text-xs text-muted-foreground">Sent</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-200 bg-red-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <XCircle className="h-8 w-8 text-red-600" />
            <div>
              <p className="text-2xl font-bold text-red-700">{failed.length}</p>
              <p className="text-xs text-muted-foreground">Failed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reminder List */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
      ) : reminders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Bell className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No reminders scheduled yet. Create invoices to automatically schedule reminders.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {reminders.map((rem: any) => {
            const typeInfo = REMINDER_TYPES[rem.type] ?? { label: rem.type, color: "text-muted-foreground" };
            return (
              <div key={rem.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
                <div className="flex items-center gap-3 min-w-0">
                  <Bell className={`h-4 w-4 shrink-0 ${typeInfo.color}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`font-medium text-sm ${typeInfo.color}`}>{typeInfo.label}</p>
                      <Badge variant="outline" className="text-xs capitalize">{rem.channel}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Invoice #{rem.invoiceId} · Scheduled: {new Date(rem.scheduledAt).toLocaleDateString()}
                      {rem.sentAt && ` · Sent: ${new Date(rem.sentAt).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={rem.status} lang={language} />
                  {rem.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => sendMutation.mutate({ reminderId: rem.id })}
                      disabled={sendMutation.isPending}
                    >
                      <Send className="h-3 w-3" />
                      Send Now
                    </Button>
                  )}
                  {rem.status === "failed" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1 text-red-600"
                      onClick={() => sendMutation.mutate({ reminderId: rem.id })}
                      disabled={sendMutation.isPending}
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
