import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Search, Mail, Phone, MessageCircle, AlertTriangle, ChevronRight, Pencil, Trash2, Send } from "lucide-react";

// ─── Send Email Dialog ────────────────────────────────────────────────────────
function SendEmailDialog({ parent }: { parent: any }) {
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
  if (!parent.email) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs border-blue-200 text-blue-700 hover:bg-blue-50" onClick={(e) => e.stopPropagation()}>
          <Mail className="h-3.5 w-3.5" />
          Email
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg" onClick={(e) => e.stopPropagation()}>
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

const PAYMENT_METHODS = [
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "both", label: "Both" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
];

const STATUSES = [
  { value: "all", label: "All Statuses" },
  { value: "active", label: "Active" },
  { value: "overdue", label: "Overdue" },
  { value: "online_only", label: "Online Only" },
  { value: "suspended", label: "Suspended" },
];

const EMPTY_FORM = {
  firstName: "", lastName: "", email: "", phone: "", whatsappNumber: "",
  preferredLanguage: "en" as "en" | "es",
  preferredContact: "both" as "email" | "whatsapp" | "both",
  paypalEmail: "", cashAppTag: "", dollaTag: "", bankName: "",
  bankAccountLast4: "", bankRoutingNumber: "", address: "", notes: "",
};

function ParentFormFields({ form, setForm }: { form: any; setForm: (f: any) => void }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>{t("parents.firstName")} *</Label>
          <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("parents.lastName")} *</Label>
          <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>{t("parents.email")}</Label>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("parents.phone")}</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>{t("parents.whatsapp")}</Label>
          <Input value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} placeholder="+1 (555) 000-0000" />
        </div>
        <div className="space-y-1.5">
          <Label>{t("parents.preferredContact")}</Label>
          <Select value={form.preferredContact} onValueChange={(v) => setForm({ ...form, preferredContact: v as any })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t("parents.preferredLanguage")}</Label>
        <Select value={form.preferredLanguage} onValueChange={(v) => setForm({ ...form, preferredLanguage: v as any })}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="border rounded-lg p-3 space-y-3">
        <p className="text-sm font-medium text-muted-foreground">{t("parents.paymentMethods")}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t("parents.paypalEmail")}</Label>
            <Input placeholder="paypal@email.com" value={form.paypalEmail} onChange={(e) => setForm({ ...form, paypalEmail: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("parents.cashAppTag")}</Label>
            <Input placeholder="$cashtag" value={form.cashAppTag} onChange={(e) => setForm({ ...form, cashAppTag: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("parents.dollaTag")}</Label>
            <Input placeholder="@username" value={form.dollaTag} onChange={(e) => setForm({ ...form, dollaTag: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("parents.bankName")}</Label>
            <Input placeholder="Bank of America" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t("parents.address")}</Label>
        <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label>{t("parents.notes")}</Label>
        <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </div>
    </div>
  );
}

function AddParentDialog({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const createMutation = trpc.parents.create.useMutation({
    onSuccess: () => {
      toast.success("Parent added successfully");
      setOpen(false);
      setForm({ ...EMPTY_FORM });
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="h-4 w-4" />{t("parents.addParent")}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("parents.addParent")}</DialogTitle></DialogHeader>
        <ParentFormFields form={form} setForm={setForm} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
          <Button
            onClick={() => createMutation.mutate(form)}
            disabled={!form.firstName || !form.lastName || createMutation.isPending}
          >
            {createMutation.isPending ? "Saving..." : t("common.save")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditParentDialog({ parent, onSuccess }: { parent: any; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    firstName: parent.firstName ?? "",
    lastName: parent.lastName ?? "",
    email: parent.email ?? "",
    phone: parent.phone ?? "",
    whatsappNumber: parent.whatsappNumber ?? "",
    preferredLanguage: (parent.preferredLanguage ?? "en") as "en" | "es",
    preferredContact: (parent.preferredContact ?? "both") as "email" | "whatsapp" | "both",
    paypalEmail: parent.paypalEmail ?? "",
    cashAppTag: parent.cashAppTag ?? "",
    dollaTag: parent.dollaTag ?? "",
    bankName: parent.bankName ?? "",
    bankAccountLast4: parent.bankAccountLast4 ?? "",
    bankRoutingNumber: parent.bankRoutingNumber ?? "",
    address: parent.address ?? "",
    notes: parent.notes ?? "",
  });

  const updateMutation = trpc.parents.update.useMutation({
    onSuccess: () => {
      toast.success("Parent updated successfully");
      setOpen(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Parent — {parent.firstName} {parent.lastName}</DialogTitle></DialogHeader>
        <ParentFormFields form={form} setForm={setForm} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            onClick={() => updateMutation.mutate({ id: parent.id, data: form })}
            disabled={!form.firstName || !form.lastName || updateMutation.isPending}
          >
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Parents() {
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const { data: parents = [], refetch } = trpc.parents.list.useQuery();
  const utils = trpc.useUtils();

  const deleteMutation = trpc.parents.delete.useMutation({
    onSuccess: () => {
      toast.success("Parent deleted successfully");
      setDeleteTarget(null);
      utils.parents.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const filtered = parents.filter((p: any) => {
    const matchSearch =
      !search ||
      `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      (p.email ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || p.accountStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  const overdueCount = parents.filter((p: any) => p.accountStatus === "overdue" || p.accountStatus === "online_only").length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("parents.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {parents.length} total
            {overdueCount > 0 && <> · <span className="text-red-600 font-medium">{overdueCount} overdue</span></>}
          </p>
        </div>
        <AddParentDialog onSuccess={refetch} />
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("parents.searchParents")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {search || statusFilter !== "all" ? "No parents match your filters." : "No parents added yet. Click 'Add Parent' to get started."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((parent: any) => {
            const isDebt = parent.accountStatus === "overdue" || parent.accountStatus === "online_only";
            return (
              <div
                key={parent.id}
                className={`flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors ${isDebt ? "border-red-200 bg-red-50/20" : ""}`}
              >
                <div
                  className="flex items-center gap-4 min-w-0 flex-1 cursor-pointer"
                  onClick={() => setLocation(`/parents/${parent.id}`)}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${isDebt ? "bg-red-100 text-red-700" : "bg-primary/10 text-primary"}`}>
                    {parent.firstName[0]}{parent.lastName[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{parent.firstName} {parent.lastName}</p>
                      {isDebt && <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      {parent.email && <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{parent.email}</span>}
                      {parent.phone && <span className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{parent.phone}</span>}
                      {parent.whatsappNumber && <span className="text-xs text-muted-foreground flex items-center gap-1"><MessageCircle className="h-3 w-3" />{parent.whatsappNumber}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  <StatusBadge status={parent.accountStatus} lang={language} />
                  {/* Send Email */}
                  <SendEmailDialog parent={parent} />
                  {/* Send WhatsApp */}
                  {parent.whatsappNumber && (
                    <a
                      href={`https://wa.me/${parent.whatsappNumber.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs border-green-200 text-green-700 hover:bg-green-50">
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </Button>
                    </a>
                  )}
                  <EditParentDialog parent={parent} onSuccess={refetch} />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => { e.stopPropagation(); setDeleteTarget(parent); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  <ChevronRight
                    className="h-4 w-4 text-muted-foreground cursor-pointer"
                    onClick={() => setLocation(`/parents/${parent.id}`)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Parent?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.firstName} {deleteTarget?.lastName}</strong> and all their associated records, including students, invoices, payments, and notes. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && deleteMutation.mutate({ id: deleteTarget.id })}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Parent"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
