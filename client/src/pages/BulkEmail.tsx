import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { formatMXNShort } from "@/lib/currency";
import {
  Mail,
  MessageSquare,
  Send,
  Users,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Clock,
} from "lucide-react";

const AVAILABLE_VARIABLES = [
  "{{parentName}}",
  "{{studentName}}",
  "{{amount}}",
  "{{dueDate}}",
  "{{invoiceNumber}}",
  "{{period}}",
  "{{daysLate}}",
  "{{paymentLink}}",
  "{{schoolName}}",
  "{{balance}}",
];

function previewTemplate(body: string, subject?: string) {
  const sampleData: Record<string, string> = {
    parentName: "María García",
    studentName: "Carlos García",
    amount: "$2,500.00",
    dueDate: "March 1, 2025",
    invoiceNumber: "INV-2025-001",
    period: "February 2025",
    daysLate: "5",
    paymentLink: "https://pay.universalone.edu",
    schoolName: "Universal One International Academy",
    balance: "$2,500.00",
  };
  let preview = body;
  let subjectPreview = subject ?? "";
  for (const [key, val] of Object.entries(sampleData)) {
    preview = preview.replaceAll(`{{${key}}}`, val);
    subjectPreview = subjectPreview.replaceAll(`{{${key}}}`, val);
  }
  return { preview, subjectPreview };
}

export default function BulkEmail() {
  const { t } = useLanguage();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<"all_late" | "overdue" | "escalated" | "all">("all_late");
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [channel, setChannel] = useState<"email" | "whatsapp" | "both">("email");
  const [templateId, setTemplateId] = useState<string>("custom");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const { data: parents = [] } = trpc.parents.list.useQuery();
  const { data: invoices = [] } = trpc.invoices.list.useQuery();
  const { data: templates = [] } = trpc.templates.list.useQuery();
  const { data: jobs = [], refetch: refetchJobs } = trpc.templates.listBulkJobs.useQuery();

  const sendMutation = trpc.templates.sendBulk.useMutation({
    onSuccess: (data) => {
      toast.success(`Message queued for ${data.sent} parent(s)`);
      setShowSendDialog(false);
      setSelectedIds(new Set());
      refetchJobs();
    },
    onError: (err) => toast.error(err.message),
  });

  // Build a map of parentId -> outstanding balance
  const parentBalances = useMemo(() => {
    const map: Record<number, { balance: number; status: string; invoiceCount: number }> = {};
    for (const inv of invoices as any[]) {
      const balance = parseFloat(inv.totalAmount) - parseFloat(inv.paidAmount ?? "0");
      if (balance > 0) {
        if (!map[inv.parentId]) {
          map[inv.parentId] = { balance: 0, status: inv.status, invoiceCount: 0 };
        }
        map[inv.parentId].balance += balance;
        map[inv.parentId].invoiceCount += 1;
        // Escalate status
        if (inv.status === "escalated") map[inv.parentId].status = "escalated";
        else if (inv.status === "overdue" && map[inv.parentId].status !== "escalated")
          map[inv.parentId].status = "overdue";
      }
    }
    return map;
  }, [invoices]);

  const filteredParents = useMemo(() => {
    return (parents as any[]).filter((p) => {
      const info = parentBalances[p.id];
      if (!info) return false;
      if (filter === "all_late") return info.status === "overdue" || info.status === "escalated";
      if (filter === "overdue") return info.status === "overdue";
      if (filter === "escalated") return info.status === "escalated";
      return info.balance > 0;
    });
  }, [parents, parentBalances, filter]);

  const toggleParent = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(filteredParents.map((p: any) => p.id)));
  const clearAll = () => setSelectedIds(new Set());

  const handleTemplateSelect = (val: string) => {
    setTemplateId(val);
    if (val !== "custom") {
      const tpl = (templates as any[]).find((t) => t.id === parseInt(val));
      if (tpl) {
        setSubject(tpl.subject ?? "");
        setBody(tpl.body);
      }
    }
  };

  const insertVariable = (v: string) => setBody((b) => b + v);

  const handleSend = () => {
    if (selectedIds.size === 0) {
      toast.error("Select at least one parent");
      return;
    }
    if (!body.trim()) {
      toast.error("Message body is required");
      return;
    }
    if (channel === "email" && !subject.trim()) {
      toast.error("Subject is required for email");
      return;
    }
    sendMutation.mutate({
      parentIds: Array.from(selectedIds),
      subject: subject || "(No subject)",
      body,
      channel,
      templateId: templateId !== "custom" ? parseInt(templateId) : null,
    });
  };

  const { preview, subjectPreview } = previewTemplate(body, subject);

  const overdueCount = Object.values(parentBalances).filter(
    (b) => b.status === "overdue" || b.status === "escalated"
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bulk Messaging</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Send grouped emails or WhatsApp messages to late-paying parents
          </p>
        </div>
        {selectedIds.size > 0 && (
          <Button className="gap-2" onClick={() => setShowSendDialog(true)}>
            <Send className="h-4 w-4" />
            Send to {selectedIds.size} Parent{selectedIds.size !== 1 ? "s" : ""}
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-red-50 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Late Parents</p>
              <p className="text-xl font-bold text-red-600">{overdueCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Selected</p>
              <p className="text-xl font-bold">{selectedIds.size}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Jobs Sent</p>
              <p className="text-xl font-bold">{jobs.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-orange-50 rounded-lg">
              <Clock className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Showing</p>
              <p className="text-xl font-bold">{filteredParents.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter + Select Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all_late">All Late (Overdue + Escalated)</SelectItem>
              <SelectItem value="overdue">Overdue Only</SelectItem>
              <SelectItem value="escalated">Escalated Only</SelectItem>
              <SelectItem value="all">All with Balance</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Button variant="outline" size="sm" onClick={selectAll} className="h-8 text-xs">
            Select All ({filteredParents.length})
          </Button>
          {selectedIds.size > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="h-8 text-xs">
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Parent List */}
      {filteredParents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">No late parents found!</p>
            <p className="text-xs text-muted-foreground mt-1">All accounts are current with this filter.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredParents.map((parent: any) => {
            const info = parentBalances[parent.id];
            const isSelected = selectedIds.has(parent.id);
            return (
              <div
                key={parent.id}
                className={`flex items-center gap-4 p-4 rounded-lg border bg-card cursor-pointer transition-colors ${
                  isSelected ? "border-primary bg-primary/5" : "hover:bg-muted/30"
                } ${info?.status === "escalated" ? "border-red-300" : ""}`}
                onClick={() => toggleParent(parent.id)}
              >
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleParent(parent.id)}
                  onClick={(e) => e.stopPropagation()}
                />
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                    info?.status === "escalated"
                      ? "bg-red-100 text-red-700"
                      : "bg-orange-100 text-orange-700"
                  }`}
                >
                  {parent.firstName?.[0]}
                  {parent.lastName?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">
                    {parent.firstName} {parent.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {parent.email ?? "No email"} · {info?.invoiceCount ?? 0} invoice(s)
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-red-600 text-sm">
                    {formatMXNShort(info?.balance ?? 0)}
                  </p>
                  <Badge
                    className={`text-xs ${
                      info?.status === "escalated"
                        ? "bg-red-100 text-red-800 border-red-200"
                        : "bg-orange-100 text-orange-800 border-orange-200"
                    } border`}
                  >
                    {info?.status === "escalated" ? "Escalated" : "Overdue"}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Past Jobs */}
      {jobs.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Recent Bulk Jobs</h2>
          <div className="space-y-2">
            {(jobs as any[]).map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-card"
              >
                <div>
                  <p className="font-medium text-sm">{job.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(job.createdAt).toLocaleString()} · {job.channel} ·{" "}
                    {job.recipientCount} recipients
                  </p>
                </div>
                <Badge
                  className={`text-xs ${
                    job.status === "completed"
                      ? "bg-green-100 text-green-800"
                      : job.status === "failed"
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  {job.status === "completed"
                    ? `Sent ${job.sentCount}`
                    : job.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Send Dialog */}
      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Send Message to {selectedIds.size} Parent{selectedIds.size !== 1 ? "s" : ""}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Channel *</Label>
                <Select value={channel} onValueChange={(v) => setChannel(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">
                      <span className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5" /> Email
                      </span>
                    </SelectItem>
                    <SelectItem value="whatsapp">
                      <span className="flex items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                      </span>
                    </SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Use Template</Label>
                <Select value={templateId} onValueChange={handleTemplateSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select template..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">Custom (write your own)</SelectItem>
                    {(templates as any[])
                      .filter(
                        (t) =>
                          t.channel === channel || channel === "both"
                      )
                      .map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {(channel === "email" || channel === "both") && (
              <div className="space-y-1.5">
                <Label>Subject *</Label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Outstanding Balance – {{invoiceNumber}}"
                />
              </div>
            )}

            {/* Variable chips */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Insert variable:</Label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVariable(v)}
                    className="px-2 py-0.5 rounded text-xs font-mono bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Message Body *</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {showPreview ? "Edit" : "Preview"}
                </Button>
              </div>
              {showPreview ? (
                <div className="border rounded-lg p-4 bg-muted/30 text-sm whitespace-pre-wrap font-mono min-h-32">
                  {(channel === "email" || channel === "both") && subjectPreview && (
                    <div className="mb-3 pb-2 border-b font-sans">
                      <span className="text-xs text-muted-foreground">Subject: </span>
                      <span className="font-semibold">{subjectPreview}</span>
                    </div>
                  )}
                  {preview}
                </div>
              ) : (
                <Textarea
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your message here..."
                  className="font-mono text-sm"
                />
              )}
            </div>

            {/* Recipients summary */}
            <div className="p-3 rounded-lg bg-muted/50 border text-sm">
              <p className="font-medium mb-1">Recipients ({selectedIds.size})</p>
              <p className="text-xs text-muted-foreground">
                {(parents as any[])
                  .filter((p) => selectedIds.has(p.id))
                  .map((p) => `${p.firstName} ${p.lastName}`)
                  .join(", ")}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowSendDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={sendMutation.isPending}
                className="gap-2"
              >
                <Send className="h-4 w-4" />
                {sendMutation.isPending
                  ? "Sending..."
                  : `Send to ${selectedIds.size} Parent${selectedIds.size !== 1 ? "s" : ""}`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
