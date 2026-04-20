import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Bell,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  PauseCircle,
  PlayCircle,
  AlertCircle,
  Zap,
  CalendarClock,
  Activity,
} from "lucide-react";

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

  // Pause dialog state
  const [pauseTarget, setPauseTarget] = useState<{ id: number; label: string } | null>(null);
  const [pauseReason, setPauseReason] = useState("");

  const { data: cronStatus, refetch: refetchCron } = trpc.reminders.getCronStatus.useQuery(
    undefined,
    { refetchInterval: 30_000 }
  );

  const runNowMutation = trpc.reminders.runNow.useMutation({
    onSuccess: (data) => {
      toast.success(`Auto-reminder run complete: ${data.sent} sent, ${data.skipped} skipped, ${data.failed} failed`);
      refetch();
      refetchCron();
    },
    onError: (err) => toast.error(err.message),
  });

  const processMutation = trpc.reminders.processPending.useMutation({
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

  const pauseMutation = trpc.reminders.pause.useMutation({
    onSuccess: () => {
      toast.success("Reminder paused");
      setPauseTarget(null);
      setPauseReason("");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const resumeMutation = trpc.reminders.resume.useMutation({
    onSuccess: () => {
      toast.success("Reminder resumed");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const handlePauseSubmit = () => {
    if (!pauseReason.trim()) {
      toast.error("A reason is required to pause this reminder");
      return;
    }
    if (!pauseTarget) return;
    pauseMutation.mutate({ id: pauseTarget.id, reason: pauseReason.trim() });
  };

  const pending = (reminders as any[]).filter((r) => r.status === "pending");
  const sent = (reminders as any[]).filter((r) => r.status === "sent");
  const failed = (reminders as any[]).filter((r) => r.status === "failed");
  const paused = (reminders as any[]).filter((r) => r.status === "paused");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("reminders.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {pending.length} pending · {sent.length} sent · {failed.length} failed · {paused.length} paused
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

      {/* Auto-Reminder Cron Status Panel */}
      <Card className="border-blue-200 bg-blue-50/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <Activity className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-blue-900">Automatic Daily Reminder Engine</p>
                <p className="text-xs text-blue-700/70">
                  Runs every day at 8:00 AM · Sends overdue emails automatically
                </p>
              </div>
            </div>
            <Button
              size="sm"
              className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => runNowMutation.mutate()}
              disabled={runNowMutation.isPending}
            >
              <Zap className={`h-3.5 w-3.5 ${runNowMutation.isPending ? "animate-pulse" : ""}`} />
              {runNowMutation.isPending ? "Running..." : "Run Now"}
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            {/* Last Run */}
            <div className="rounded-lg bg-white border border-blue-100 p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" /> Last Run
              </p>
              {cronStatus?.lastRun ? (
                <>
                  <p className="font-semibold text-sm">
                    {new Date(cronStatus.lastRun.ranAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {cronStatus.lastRun.sent} sent · {cronStatus.lastRun.skipped} skipped
                    {cronStatus.lastRun.failed > 0 && (
                      <span className="text-red-600"> · {cronStatus.lastRun.failed} failed</span>
                    )}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground text-xs">Not run yet this session</p>
              )}
            </div>

            {/* Next Run */}
            <div className="rounded-lg bg-white border border-blue-100 p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <CalendarClock className="h-3 w-3" /> Next Scheduled Run
              </p>
              {cronStatus?.nextRunAt ? (
                <p className="font-semibold text-sm">
                  {new Date(cronStatus.nextRunAt).toLocaleString()}
                </p>
              ) : (
                <p className="text-muted-foreground text-xs">Calculating...</p>
              )}
            </div>

            {/* Pending count */}
            <div className="rounded-lg bg-white border border-blue-100 p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Clock className="h-3 w-3" /> Pending Reminders
              </p>
              <p className="font-semibold text-sm">
                {cronStatus?.pendingCount ?? 0} reminder{(cronStatus?.pendingCount ?? 0) !== 1 ? "s" : ""} queued
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Will send at next run</p>
            </div>
          </div>

          {/* Show errors from last run if any */}
          {cronStatus?.lastRun?.errors && cronStatus.lastRun.errors.length > 0 && (
            <div className="mt-3 p-2 rounded bg-red-50 border border-red-200">
              <p className="text-xs font-medium text-red-700 mb-1">Errors from last run:</p>
              {cronStatus.lastRun.errors.map((e, i) => (
                <p key={i} className="text-xs text-red-600">{e}</p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-yellow-200 bg-yellow-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="h-7 w-7 text-yellow-600" />
            <div>
              <p className="text-2xl font-bold text-yellow-700">{pending.length}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle className="h-7 w-7 text-green-600" />
            <div>
              <p className="text-2xl font-bold text-green-700">{sent.length}</p>
              <p className="text-xs text-muted-foreground">Sent</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-200 bg-red-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <XCircle className="h-7 w-7 text-red-600" />
            <div>
              <p className="text-2xl font-bold text-red-700">{failed.length}</p>
              <p className="text-xs text-muted-foreground">Failed</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-slate-50/30">
          <CardContent className="p-4 flex items-center gap-3">
            <PauseCircle className="h-7 w-7 text-slate-500" />
            <div>
              <p className="text-2xl font-bold text-slate-700">{paused.length}</p>
              <p className="text-xs text-muted-foreground">Paused</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Paused Reminders Banner */}
      {paused.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/40">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <PauseCircle className="h-4 w-4 text-amber-600" />
              <p className="text-sm font-semibold text-amber-800">
                {paused.length} Paused Reminder{paused.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="space-y-2">
              {paused.map((rem: any) => {
                const typeInfo = REMINDER_TYPES[rem.type] ?? { label: rem.type, color: "" };
                return (
                  <div
                    key={rem.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-lg bg-white border border-amber-200"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{typeInfo.label}</p>
                      <p className="text-xs text-muted-foreground">Invoice #{rem.invoiceId}</p>
                      {rem.pauseReason && (
                        <div className="flex items-start gap-1 mt-1">
                          <AlertCircle className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
                          <p className="text-xs text-amber-700 italic">"{rem.pauseReason}"</p>
                        </div>
                      )}
                      {rem.pausedAt && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Paused: {new Date(rem.pausedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1 shrink-0 border-green-300 text-green-700 hover:bg-green-50"
                      onClick={() => resumeMutation.mutate({ id: rem.id })}
                      disabled={resumeMutation.isPending}
                    >
                      <PlayCircle className="h-3 w-3" />
                      Resume
                    </Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reminder List */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
      ) : reminders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Bell className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">
              No reminders scheduled yet. Create invoices to automatically schedule reminders.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {(reminders as any[])
            .filter((r) => r.status !== "paused")
            .map((rem: any) => {
              const typeInfo = REMINDER_TYPES[rem.type] ?? {
                label: rem.type,
                color: "text-muted-foreground",
              };
              return (
                <div
                  key={rem.id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Bell className={`h-4 w-4 shrink-0 ${typeInfo.color}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`font-medium text-sm ${typeInfo.color}`}>
                          {typeInfo.label}
                        </p>
                        <Badge variant="outline" className="text-xs capitalize">
                          {rem.channel}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Invoice #{rem.invoiceId} · Scheduled:{" "}
                        {new Date(rem.scheduledAt).toLocaleDateString()}
                        {rem.sentAt && ` · Sent: ${new Date(rem.sentAt).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={rem.status} lang={language} />
                    {rem.status === "pending" && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() =>
                            sendMutation.mutate({ reminderId: rem.id })
                          }
                          disabled={sendMutation.isPending}
                        >
                          <Send className="h-3 w-3" />
                          Send Now
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1 text-amber-600 border-amber-300 hover:bg-amber-50"
                          onClick={() => {
                            const typeInfo = REMINDER_TYPES[rem.type] ?? { label: rem.type };
                            setPauseTarget({ id: rem.id, label: typeInfo.label });
                            setPauseReason("");
                          }}
                        >
                          <PauseCircle className="h-3 w-3" />
                          Pause
                        </Button>
                      </>
                    )}
                    {rem.status === "failed" && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1 text-red-600"
                          onClick={() =>
                            sendMutation.mutate({ reminderId: rem.id })
                          }
                          disabled={sendMutation.isPending}
                        >
                          <RefreshCw className="h-3 w-3" />
                          Retry
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1 text-amber-600 border-amber-300 hover:bg-amber-50"
                          onClick={() => {
                            const typeInfo = REMINDER_TYPES[rem.type] ?? { label: rem.type };
                            setPauseTarget({ id: rem.id, label: typeInfo.label });
                            setPauseReason("");
                          }}
                        >
                          <PauseCircle className="h-3 w-3" />
                          Pause
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Pause Dialog — mandatory note required */}
      <Dialog open={!!pauseTarget} onOpenChange={(o) => !o && setPauseTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PauseCircle className="h-5 w-5 text-amber-600" />
              Pause Reminder
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {pauseTarget && (
              <div className="p-3 rounded-lg bg-muted/50 border text-sm">
                <p className="font-medium">{pauseTarget.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  This reminder will be paused and will not send automatically until resumed.
                </p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1">
                Reason for Pausing
                <span className="text-destructive text-xs ml-1">* Required</span>
              </Label>
              <Textarea
                rows={3}
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
                placeholder="e.g. Parent called — payment arrangement agreed for next Friday. Do not send automated reminders until confirmed."
                className="text-sm"
              />
              <p className="text-xs text-muted-foreground">
                This note will be saved and visible to all staff on this reminder.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPauseTarget(null)}>
                Cancel
              </Button>
              <Button
                className="gap-2 bg-amber-600 hover:bg-amber-700 text-white"
                onClick={handlePauseSubmit}
                disabled={pauseMutation.isPending || !pauseReason.trim()}
              >
                <PauseCircle className="h-4 w-4" />
                {pauseMutation.isPending ? "Pausing..." : "Pause Reminder"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
