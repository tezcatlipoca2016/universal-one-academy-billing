import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/StatusBadge";
import { SendReceiptDialog } from "@/components/SendReceiptDialog";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Bell,
  DollarSign,
  Zap,
  Mail,
  MessageCircle,
  Send,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { formatMXNShort } from "@/lib/currency";

// ─── Send Email from Invoice Dialog ────────────────────────────────────────────────────────
function SendEmailFromInvoiceButton({ parent, invoiceId }: { parent: any; invoiceId: number }) {
  const sendMutation = trpc.invoices.sendInvoiceEmail.useMutation({
    onSuccess: () => toast.success(`Invoice email sent to ${parent.email}`),
    onError: (err) => toast.error(err.message),
  });
  if (!parent?.email) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      className="h-8 gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50"
      disabled={sendMutation.isPending}
      onClick={() => sendMutation.mutate({ id: invoiceId })}
    >
      <Mail className="h-3.5 w-3.5" />
      {sendMutation.isPending ? "Sending..." : "Email Invoice"}
    </Button>
  );
}

const PAYMENT_METHODS = [
  { value: "stripe", label: "Online Payment (Stripe)" },
  { value: "paypal", label: "PayPal" },
  { value: "cash_app", label: "Cash App" },
  { value: "dolla", label: "Dolla App" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

function RecordPaymentDialog({ invoice, parent, onSuccess }: { invoice: any; parent: any; onSuccess: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().split("T")[0]);
  const utils = trpc.useUtils();

  const balance = parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount ?? "0");

  const recordMutation = trpc.payments.record.useMutation({
    onSuccess: (data) => {
      toast.success("Payment recorded successfully!");
      if (data.receiptUrl) {
        toast.success("Receipt generated", { description: "Click to download", action: { label: "Download", onClick: () => window.open(data.receiptUrl!, "_blank") } });
      }
      // Invalidate dashboard so Collected and Outstanding totals update immediately
      utils.dashboard.summary.invalidate();
      utils.dashboard.quarterlyProjections.invalidate();
      utils.dashboard.monthlyTrend.invalidate();
      setOpen(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2" disabled={invoice.status === "paid" || invoice.status === "cancelled"}>
          <CreditCard className="h-4 w-4" />
          {t("invoices.recordPayment")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{t("invoices.recordPayment")}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="p-3 bg-muted/30 rounded-lg">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Invoice Total:</span>
              <span className="font-medium">${parseFloat(invoice.totalAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-muted-foreground">Already Paid:</span>
              <span className="font-medium">${parseFloat(invoice.paidAmount ?? "0").toFixed(2)}</span>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between text-sm font-bold">
              <span>Balance Due:</span>
              <span className="text-red-600">${balance.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("payments.amount")} *</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                max={balance}
                className="pl-7"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={balance.toFixed(2)}
              />
            </div>
            <Button variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground" onClick={() => setAmount(balance.toFixed(2))}>
              Pay full balance (${balance.toFixed(2)})
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label>{t("payments.method")} *</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Payment method quick links */}
          {parent && (
            <div className="flex flex-wrap gap-2">
              {parent.paypalEmail && (
                <a href={`https://www.paypal.com/paypalme/${encodeURIComponent(parent.paypalEmail)}`} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                    <ExternalLink className="h-3 w-3" />PayPal
                  </Button>
                </a>
              )}
              {parent.cashAppTag && (
                <a href={`https://cash.app/${parent.cashAppTag.startsWith("$") ? parent.cashAppTag : "$" + parent.cashAppTag}`} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                    <ExternalLink className="h-3 w-3" />Cash App
                  </Button>
                </a>
              )}
              {parent.dollaTag && (
                <a href={`https://dollaapp.com/${parent.dollaTag}`} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                    <ExternalLink className="h-3 w-3" />Dolla
                  </Button>
                </a>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("payments.date")}</Label>
              <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("payments.reference")}</Label>
              <Input placeholder="Optional" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("common.notes")}</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button
              onClick={() => recordMutation.mutate({
                invoiceId: invoice.id,
                amount: amount || balance.toFixed(2),
                method: method as any,
                transactionReference: reference || null,
                notes: notes || null,
                paidAt: new Date(paidAt),
              })}
              disabled={recordMutation.isPending}
            >
              {recordMutation.isPending ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const invoiceId = parseInt(id ?? "0");
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();

  const { data, isLoading, refetch } = trpc.invoices.getById.useQuery({ id: invoiceId });
  const { data: parents = [] } = trpc.parents.list.useQuery();
  const { data: allStudents = [] } = trpc.students.list.useQuery();

  const stripeCheckout = trpc.stripe.createCheckoutSession.useMutation({
    onSuccess: (data) => {
      if (data.checkoutUrl) {
        toast.info("Redirecting to secure payment...");
        window.open(data.checkoutUrl, "_blank");
      }
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Loading...</div>;
  if (!data) return <div className="text-center py-20 text-muted-foreground">Invoice not found</div>;

  const { invoice, lineItems, payments, reminders, history } = data;
  const parent = parents.find((p: any) => p.id === invoice.parentId);
  const balance = parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount ?? "0");
  const isDebt = invoice.status === "overdue" || invoice.status === "escalated";

  // Family invoice: no studentId on invoice but line items have per-child studentIds
  const isFamilyInvoice = !invoice.studentId && (lineItems as any[]).some((item) => item.studentId);
  const childGroups: Array<{ studentId: number; studentName: string; subtotal: number; items: any[] }> = [];
  if (isFamilyInvoice) {
    const groupMap = new Map<number, { studentName: string; subtotal: number; items: any[] }>();
    for (const item of lineItems as any[]) {
      const sid = item.studentId as number | null;
      if (!sid) continue;
      if (!groupMap.has(sid)) {
        const student = (allStudents as any[]).find((s) => s.id === sid);
        const name = student ? `${student.firstName} ${student.lastName}` : `Student #${sid}`;
        groupMap.set(sid, { studentName: name, subtotal: 0, items: [] });
      }
      const g = groupMap.get(sid)!;
      g.items.push(item);
      g.subtotal += parseFloat(item.totalPrice);
    }
    groupMap.forEach((val, key) => childGroups.push({ studentId: key, ...val }));
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/invoices")} className="gap-1">
          <ArrowLeft className="h-4 w-4" />{t("common.back")}
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">{invoice.invoiceNumber}</h1>
            <StatusBadge status={invoice.status} lang={language} />
            {isDebt && <AlertTriangle className="h-4 w-4 text-red-500 debt-indicator" />}
          </div>
          {invoice.periodLabel && <p className="text-sm text-muted-foreground">{invoice.periodLabel}</p>}
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* Email parent */}
          <SendEmailFromInvoiceButton parent={parent} invoiceId={invoice.id} />
          {/* WhatsApp parent */}
          {parent?.whatsappNumber && (
            <a href={`https://wa.me/${parent.whatsappNumber.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="h-8 gap-1.5 border-green-200 text-green-700 hover:bg-green-50">
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </Button>
            </a>
          )}
          {invoice.receiptUrl && (
            <a href={invoice.receiptUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Download className="h-3.5 w-3.5" />
                Receipt
              </Button>
            </a>
          )}
          {invoice.status !== "paid" && invoice.status !== "cancelled" && balance > 0 && (
            <Button
              variant="default"
              size="sm"
              className="gap-1.5 bg-[#635bff] hover:bg-[#5147e0] text-white"
              onClick={() => stripeCheckout.mutate({ invoiceId: invoice.id, origin: window.location.origin })}
              disabled={stripeCheckout.isPending}
            >
              <Zap className="h-3.5 w-3.5" />
              {stripeCheckout.isPending ? "Loading..." : "Pay Online"}
            </Button>
          )}
          <RecordPaymentDialog invoice={invoice} parent={parent} onSuccess={refetch} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Invoice Summary */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Invoice Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Billed To</p>
                <p className="font-medium">{parent ? `${parent.firstName} ${parent.lastName}` : "Unknown"}</p>
                {parent?.email && <p className="text-xs text-muted-foreground">{parent.email}</p>}
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Due Date</p>
                <p className="font-medium">{new Date(invoice.dueDate).toLocaleDateString()}</p>
                <p className="text-muted-foreground text-xs">Issued: {new Date(invoice.issuedDate).toLocaleDateString()}</p>
              </div>
            </div>

            <Separator />

            {/* Line Items — grouped by child for family invoices */}
            {isFamilyInvoice ? (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Family Invoice — Children</p>
                {childGroups.map((group) => (
                  <div key={group.studentId} className="rounded-lg border overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#1e3a5f]">
                      <span className="text-sm font-semibold text-[#c9a84c]">👤 {group.studentName}</span>
                      <span className="text-xs text-blue-200">Subtotal: <strong className="text-white">{formatMXNShort(group.subtotal.toFixed(2))}</strong></span>
                    </div>
                    <div className="divide-y">
                      <div className="grid grid-cols-12 gap-2 px-3 py-1.5 text-xs text-muted-foreground font-medium bg-muted/30">
                        <span className="col-span-6">{t("invoices.description")}</span>
                        <span className="col-span-2 text-center">{t("invoices.quantity")}</span>
                        <span className="col-span-2 text-right">{t("invoices.unitPrice")}</span>
                        <span className="col-span-2 text-right">{t("invoices.total")}</span>
                      </div>
                      {group.items.map((item: any) => (
                        <div key={item.id} className="grid grid-cols-12 gap-2 px-3 text-sm py-1.5">
                          <span className="col-span-6">{language === "es" && item.descriptionEs ? item.descriptionEs : item.description}</span>
                          <span className="col-span-2 text-center text-muted-foreground">{item.quantity}</span>
                          <span className="col-span-2 text-right">{formatMXNShort(item.unitPrice)}</span>
                          <span className="col-span-2 text-right font-medium">{formatMXNShort(item.totalPrice)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground font-medium">
                  <span className="col-span-6">{t("invoices.description")}</span>
                  <span className="col-span-2 text-center">{t("invoices.quantity")}</span>
                  <span className="col-span-2 text-right">{t("invoices.unitPrice")}</span>
                  <span className="col-span-2 text-right">{t("invoices.total")}</span>
                </div>
                {(lineItems as any[]).map((item: any) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 text-sm py-1.5 border-b last:border-0">
                    <span className="col-span-6">{language === "es" && item.descriptionEs ? item.descriptionEs : item.description}</span>
                    <span className="col-span-2 text-center text-muted-foreground">{item.quantity}</span>
                    <span className="col-span-2 text-right">{formatMXNShort(item.unitPrice)}</span>
                    <span className="col-span-2 text-right font-medium">{formatMXNShort(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
            )}

            <Separator />

            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatMXNShort(invoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Paid</span>
                <span className="text-green-600">-{formatMXNShort(invoice.paidAmount ?? "0")}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-1 border-t">
                <span>Balance Due</span>
                <span className={balance > 0 ? "text-red-600" : "text-green-600"}>{formatMXNShort(balance)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Payment Summary */}
          <Card>
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-sm">Payments ({payments.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pb-4">
              {payments.length === 0 ? (
                <p className="text-xs text-muted-foreground">No payments yet</p>
              ) : (
                payments.map((pmt: any) => (
                  <div key={pmt.id} className="rounded-lg border p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <p className="text-xs font-medium capitalize">{pmt.method.replace(/_/g, " ")}</p>
                        <p className="text-xs text-muted-foreground">{new Date(pmt.paidAt).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-green-700">{formatMXNShort(pmt.amount)}</span>
                        {pmt.receiptUrl && (
                          <a href={pmt.receiptUrl} target="_blank" rel="noopener noreferrer">
                            <FileText className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                          </a>
                        )}
                      </div>
                    </div>
                    {parent?.email && (
                      <SendReceiptDialog
                        paymentId={pmt.id}
                        paymentAmount={formatMXNShort(pmt.amount)}
                        paymentMethod={pmt.method}
                        paymentDate={new Date(pmt.paidAt).toLocaleDateString()}
                        parentName={parent ? `${parent.firstName} ${parent.lastName}` : "Parent"}
                        parentEmail={parent.email}
                        invoiceNumber={invoice.invoiceNumber}
                      />
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Reminders */}
          <Card>
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Bell className="h-3.5 w-3.5" />
                Reminders ({reminders.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 pb-4">
              {reminders.slice(0, 5).map((rem: any) => (
                <div key={rem.id} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground capitalize">{rem.type.replace(/_/g, " ")}</span>
                  <StatusBadge status={rem.status} lang={language} className="text-xs" />
                </div>
              ))}
              {reminders.length === 0 && <p className="text-xs text-muted-foreground">No reminders scheduled</p>}
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <Card>
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Activity Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-4">
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground">No status changes recorded yet.</p>
              ) : (
                <ol className="relative border-l border-border ml-2 space-y-0">
                  {history.map((h: any) => {
                    const isPayment = h.eventType === "payment";
                    return (
                      <li key={h.id} className="mb-5 ml-4 last:mb-0">
                        {/* Timeline dot — green for payment, primary for status change */}
                        <span className={`absolute -left-[7px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-background border-2 ${isPayment ? "border-green-500" : "border-primary"}`} />
                        <div className="flex flex-col gap-1">
                          {isPayment ? (
                            /* Payment event row */
                            <div className="flex items-center gap-1.5">
                              <DollarSign className="h-3.5 w-3.5 text-green-600 shrink-0" />
                              <span className="text-xs font-medium text-green-700">{h.note}</span>
                            </div>
                          ) : (
                            /* Status change row */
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
                          {h.reason && (
                            <p className="text-xs text-muted-foreground italic">{h.reason}</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {invoice.notes && (
        <Card>
          <CardContent className="py-3 px-4">
            <p className="text-xs text-muted-foreground font-medium mb-1">Notes</p>
            <p className="text-sm">{invoice.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
