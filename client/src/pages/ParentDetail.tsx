import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { formatMXNShort } from "@/lib/currency";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ArrowLeft,
  Mail,
  Phone,
  MessageCircle,
  ExternalLink,
  Plus,
  FileText,
  CreditCard,
  Clock,
  StickyNote,
  Edit,
  AlertTriangle,
  GraduationCap,
  DollarSign,
  Send,
  ArrowRight,
  Activity,
} from "lucide-react";

// ─── Send Email Button (inline dialog for ParentDetail) ──────────────────────────────
function SendEmailFromDetailButton({ parent }: { parent: any }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const sendMutation = trpc.parents.sendEmail.useMutation({
    onSuccess: () => {
      toast.success(`Email sent to ${parent.email}`);
      setOpen(false);
      setSubject("");
      setBody("");
    },
    onError: (err) => toast.error(err.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs border-blue-200 text-blue-700 hover:bg-blue-50">
          <Mail className="h-3.5 w-3.5" />
          Send Email
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-blue-600" />
            Send Email to {parent.firstName} {parent.lastName}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 pt-1">
          <div className="text-xs text-muted-foreground bg-muted/50 rounded px-3 py-2">
            To: <span className="font-medium text-foreground">{parent.email}</span>
          </div>
          <div className="space-y-1.5">
            <Label>Subject *</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Payment Reminder — January 2025" />
          </div>
          <div className="space-y-1.5">
            <Label>Message *</Label>
            <Textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Dear ${parent.firstName},\n\n...`} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() => sendMutation.mutate({ parentId: parent.id, subject, body })}
              disabled={!subject || !body || sendMutation.isPending}
              className="gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              {sendMutation.isPending ? "Sending..." : "Send Email"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Activity Timeline Component ────────────────────────────────────────────
function ActivityTimeline({ parentId, language }: { parentId: number; language: "en" | "es" }) {
  const { data: activity, isLoading } = trpc.parents.getActivity.useQuery({ parentId });

  if (isLoading) return <p className="text-sm text-muted-foreground text-center py-8">Loading activity...</p>;
  if (!activity || activity.length === 0) {
    return (
      <div className="text-center py-12">
        <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
        <p className="text-xs text-muted-foreground mt-1">Activity will appear here as invoices are created and payments are recorded.</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground mb-3">{activity.length} event{activity.length !== 1 ? "s" : ""} across all invoices</p>
      <ol className="relative border-l border-border ml-2 space-y-0">
        {activity.map((h: any) => {
          const isPayment = h.eventType === "payment";
          return (
            <li key={h.id} className="mb-5 ml-4 last:mb-0">
              <span
                className={`absolute -left-[7px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-background border-2 ${
                  isPayment ? "border-green-500" : "border-primary"
                }`}
              />
              <div className="flex flex-col gap-1">
                {/* Invoice reference badge */}
                {h.invoiceNumber && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted/50 rounded px-1.5 py-0.5 w-fit">
                    <FileText className="h-2.5 w-2.5" />
                    {h.invoiceNumber}
                  </span>
                )}
                {isPayment ? (
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-green-600 shrink-0" />
                    <span className="text-xs font-medium text-green-700">{h.note}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {h.fromStatus && (
                      <>
                        <StatusBadge status={h.fromStatus} lang={language} />
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      </>
                    )}
                    <StatusBadge status={h.toStatus} lang={language} />
                  </div>
                )}
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{h.changedByName ?? "System"}</span>
                  <span>·</span>
                  <span>{new Date(h.createdAt).toLocaleString()}</span>
                </div>
                {h.reason && <p className="text-xs text-muted-foreground italic">{h.reason}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const PAYMENT_METHOD_ICONS: Record<string, { label: string; color: string; buildUrl: (tag: string) => string }> = {
  paypal: { label: "PayPal", color: "bg-blue-600 hover:bg-blue-700", buildUrl: (email) => `https://www.paypal.com/paypalme/${encodeURIComponent(email)}` },
  cashApp: { label: "Cash App", color: "bg-green-600 hover:bg-green-700", buildUrl: (tag) => `https://cash.app/${tag.startsWith("$") ? tag : "$" + tag}` },
  dolla: { label: "Dolla App", color: "bg-purple-600 hover:bg-purple-700", buildUrl: (tag) => `https://dollaapp.com/${tag}` },
};

export default function ParentDetail() {
  const { id } = useParams<{ id: string }>();
  const parentId = parseInt(id ?? "0");
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();
  const [noteText, setNoteText] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  const { data, isLoading, refetch } = trpc.parents.getById.useQuery({ id: parentId });
  const utils = trpc.useUtils();

  const addNoteMutation = trpc.parents.addNote.useMutation({
    onSuccess: () => {
      toast.success("Note added");
      setNoteText("");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateStatusMutation = trpc.parents.update.useMutation({
    onSuccess: () => {
      toast.success("Status updated");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Loading...</div>;
  if (!data) return <div className="text-center py-20 text-muted-foreground">Parent not found</div>;

  const { parent, students, invoices, payments, notes, history } = data;
  const totalOutstanding = invoices
    .filter((inv: any) => inv.status !== "paid" && inv.status !== "cancelled")
    .reduce((sum: number, inv: any) => sum + parseFloat(inv.totalAmount) - parseFloat(inv.paidAmount ?? "0"), 0);
  const isDebt = parent.accountStatus === "overdue" || parent.accountStatus === "online_only";

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/parents")} className="gap-1 shrink-0">
          <ArrowLeft className="h-4 w-4" />
          {t("common.back")}
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold">{parent.firstName} {parent.lastName}</h1>
            <StatusBadge status={parent.accountStatus} lang={language} />
            {isDebt && (
              <Badge className="bg-red-100 text-red-700 border-red-200 border gap-1">
                <AlertTriangle className="h-3 w-3" />
                {formatMXNShort(totalOutstanding)} outstanding
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            {parent.email && (
              <a href={`mailto:${parent.email}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />{parent.email}
              </a>
            )}
            {parent.phone && (
              <a href={`tel:${parent.phone}`} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />{parent.phone}
              </a>
            )}
            {parent.whatsappNumber && (
              <a href={`https://wa.me/${parent.whatsappNumber.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-sm text-green-600 hover:underline flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5" />{parent.whatsappNumber}
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {/* Email button */}
          {parent.email && (
            <SendEmailFromDetailButton parent={parent} />
          )}
          {/* WhatsApp button */}
          {parent.whatsappNumber && (
            <a href={`https://wa.me/${parent.whatsappNumber.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs border-green-200 text-green-700 hover:bg-green-50">
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </Button>
            </a>
          )}
          <Select
            value={parent.accountStatus}
            onValueChange={(v) => updateStatusMutation.mutate({ id: parentId, data: { accountStatus: v as any } })}
          >
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="online_only">Online Only</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => setLocation(`/invoices?parentId=${parentId}`)} className="gap-1">
            <Plus className="h-3.5 w-3.5" />
            Invoice
          </Button>
        </div>
      </div>

      {/* Payment Method Quick Links */}
      {(parent.paypalEmail || parent.cashAppTag || parent.dollaTag || parent.bankName) && (
        <Card>
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm text-muted-foreground font-medium">{t("parents.paymentMethods")}</CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="flex flex-wrap gap-2">
              {parent.paypalEmail && (
                <a href={`https://www.paypal.com/paypalme/${encodeURIComponent(parent.paypalEmail)}`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-8 text-xs">
                    <ExternalLink className="h-3 w-3" />
                    PayPal
                  </Button>
                </a>
              )}
              {parent.cashAppTag && (
                <a href={`https://cash.app/${parent.cashAppTag.startsWith("$") ? parent.cashAppTag : "$" + parent.cashAppTag}`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1.5 h-8 text-xs">
                    <ExternalLink className="h-3 w-3" />
                    Cash App ({parent.cashAppTag})
                  </Button>
                </a>
              )}
              {parent.dollaTag && (
                <a href={`https://dollaapp.com/${parent.dollaTag}`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white gap-1.5 h-8 text-xs">
                    <ExternalLink className="h-3 w-3" />
                    Dolla App
                  </Button>
                </a>
              )}
              {parent.bankName && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs text-muted-foreground bg-muted/30">
                  <DollarSign className="h-3 w-3" />
                  {parent.bankName} {parent.bankAccountLast4 ? `···${parent.bankAccountLast4}` : ""}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="invoices">
        <TabsList className="grid grid-cols-5 w-full max-w-xl">
          <TabsTrigger value="invoices" className="gap-1 text-xs">
            <FileText className="h-3.5 w-3.5" />
            Invoices ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1 text-xs">
            <CreditCard className="h-3.5 w-3.5" />
            Payments ({payments.length})
          </TabsTrigger>
          <TabsTrigger value="students" className="gap-1 text-xs">
            <GraduationCap className="h-3.5 w-3.5" />
            Students ({students.length})
          </TabsTrigger>
          <TabsTrigger value="notes" className="gap-1 text-xs">
            <StickyNote className="h-3.5 w-3.5" />
            Notes ({notes.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1 text-xs">
            <Clock className="h-3.5 w-3.5" />
            History
          </TabsTrigger>
        </TabsList>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="mt-4">
          <div className="space-y-2">
            {invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No invoices yet</p>
            ) : (
              invoices.map((inv: any) => (
                <div
                  key={inv.id}
                  className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors ${inv.status === "overdue" || inv.status === "escalated" ? "border-red-200 bg-red-50/20" : ""}`}
                  onClick={() => setLocation(`/invoices/${inv.id}`)}
                >
                  <div>
                    <p className="font-medium text-sm">{inv.invoiceNumber}</p>
                    <p className="text-xs text-muted-foreground">{inv.periodLabel ?? "—"} · Due {new Date(inv.dueDate).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatMXNShort(inv.totalAmount)}</p>
                      <p className="text-xs text-muted-foreground">Paid: {formatMXNShort(inv.paidAmount ?? "0")}</p>
                    </div>
                    <StatusBadge status={inv.status} lang={language} />
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-4">
          <div className="space-y-2">
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No payments recorded yet</p>
            ) : (
              payments.map((pmt: any) => (
                <div key={pmt.id} className="flex items-center justify-between p-4 rounded-lg border">
                  <div>
                    <p className="font-medium text-sm capitalize">{pmt.method.replace(/_/g, " ")}</p>
                    <p className="text-xs text-muted-foreground">{new Date(pmt.paidAt).toLocaleDateString()}</p>
                    {pmt.transactionReference && <p className="text-xs text-muted-foreground">Ref: {pmt.transactionReference}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-green-700">{formatMXNShort(pmt.amount)}</p>
                    {pmt.receiptUrl && (
                      <a href={pmt.receiptUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                          <FileText className="h-3 w-3" />
                          Receipt
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* Students Tab */}
        <TabsContent value="students" className="mt-4">
          <div className="space-y-2">
            {students.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No students linked to this parent</p>
            ) : (
              students.map((student: any) => (
                <div key={student.id} className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                      {student.firstName[0]}{student.lastName[0]}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{student.firstName} {student.lastName}</p>
                      {student.grade && <p className="text-xs text-muted-foreground">Grade {student.grade}</p>}
                    </div>
                  </div>
                  <StatusBadge status={student.status} lang={language} />
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* Notes Tab */}
        <TabsContent value="notes" className="mt-4 space-y-4">
          <div className="flex gap-2">
            <Textarea
              placeholder="Add a note about this parent's payment arrangements, preferences, or any other relevant information..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={2}
              className="flex-1"
            />
            <Button
              onClick={() => addNoteMutation.mutate({ parentId, content: noteText })}
              disabled={!noteText.trim() || addNoteMutation.isPending}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-2">
            {notes.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No notes yet</p>
            ) : (
              notes.map((note: any) => (
                <div key={note.id} className="p-3 rounded-lg bg-muted/30 border">
                  <p className="text-sm">{note.content}</p>
                  <p className="text-xs text-muted-foreground mt-1.5">{new Date(note.createdAt).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* Activity Timeline Tab */}
        <TabsContent value="history" className="mt-4">
          <ActivityTimeline parentId={parentId} language={language as "en" | "es"} />
        </TabsContent>
      </Tabs>

      {/* Parent Info Card */}
      {parent.notes && (
        <Card>
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm text-muted-foreground font-medium">Profile Notes</CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <p className="text-sm">{parent.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
