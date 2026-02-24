import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { formatMXNShort } from "@/lib/currency";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Search, Trash2, ChevronRight, AlertTriangle } from "lucide-react";

const FEE_TYPES = [
  { value: "tuition", label: "Tuition" },
  { value: "books", label: "Books" },
  { value: "digital_inscription", label: "Digital Inscription" },
  { value: "physical_inscription", label: "Physical Inscription" },
  { value: "damaged_property", label: "Damaged Property" },
  { value: "misc", label: "Miscellaneous" },
];

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "partial", label: "Partial" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "escalated", label: "Escalated" },
];

interface LineItem {
  description: string;
  descriptionEs: string;
  quantity: number;
  unitPrice: string;
  feeCategoryId?: number | null;
}

function CreateInvoiceDialog({ parents, students, feeCategories, defaultParentId, onSuccess }: {
  parents: any[];
  students: any[];
  feeCategories: any[];
  defaultParentId?: number;
  onSuccess: () => void;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [parentId, setParentId] = useState(defaultParentId ? String(defaultParentId) : "");
  const [studentId, setStudentId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", descriptionEs: "", quantity: 1, unitPrice: "", feeCategoryId: null },
  ]);

  const filteredStudents = students.filter((s: any) => !parentId || s.parentId === parseInt(parentId));

  const addLineItem = () => setLineItems([...lineItems, { description: "", descriptionEs: "", quantity: 1, unitPrice: "", feeCategoryId: null }]);
  const removeLineItem = (idx: number) => setLineItems(lineItems.filter((_, i) => i !== idx));
  const updateLineItem = (idx: number, field: keyof LineItem, value: any) => {
    const updated = [...lineItems];
    updated[idx] = { ...updated[idx], [field]: value };
    // Auto-fill from fee category
    if (field === "feeCategoryId" && value) {
      const cat = feeCategories.find((c: any) => c.id === parseInt(value));
      if (cat) {
        updated[idx].description = cat.name;
        updated[idx].descriptionEs = cat.nameEs ?? cat.name;
        if (cat.defaultAmount) updated[idx].unitPrice = cat.defaultAmount;
      }
    }
    setLineItems(updated);
  };

  const total = lineItems.reduce((sum, item) => sum + (parseFloat(item.unitPrice) || 0) * item.quantity, 0);

  const createMutation = trpc.invoices.create.useMutation({
    onSuccess: () => {
      toast.success("Invoice created successfully");
      setOpen(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = () => {
    if (!parentId || !dueDate || lineItems.some((i) => !i.description || !i.unitPrice)) {
      toast.error("Please fill in all required fields");
      return;
    }
    createMutation.mutate({
      parentId: parseInt(parentId),
      studentId: studentId ? parseInt(studentId) : null,
      dueDate: new Date(dueDate),
      periodLabel: periodLabel || null,
      notes: notes || null,
      lineItems: lineItems.map((item) => ({
        description: item.description,
        descriptionEs: item.descriptionEs || null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        feeCategoryId: item.feeCategoryId ? item.feeCategoryId : null,
      })),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="h-4 w-4" />{t("invoices.createInvoice")}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("invoices.createInvoice")}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("invoices.parent")} *</Label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger><SelectValue placeholder="Select parent..." /></SelectTrigger>
                <SelectContent>
                  {parents.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.firstName} {p.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("invoices.student")}</Label>
              <Select value={studentId} onValueChange={setStudentId}>
                <SelectTrigger><SelectValue placeholder="Select student..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {filteredStudents.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.firstName} {s.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("invoices.dueDate")} *</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("invoices.period")}</Label>
              <Input placeholder="e.g. January 2025, Q1 2025" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">{t("invoices.lineItems")}</Label>
              <Button variant="outline" size="sm" onClick={addLineItem} className="gap-1 h-7 text-xs">
                <Plus className="h-3 w-3" />{t("invoices.addLineItem")}
              </Button>
            </div>
            <div className="space-y-2">
              {lineItems.map((item, idx) => (
                <div key={idx} className="border rounded-lg p-3 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2 space-y-1">
                      <Label className="text-xs">Fee Category</Label>
                      <Select value={item.feeCategoryId ? String(item.feeCategoryId) : "custom"} onValueChange={(v) => updateLineItem(idx, "feeCategoryId", v === "custom" ? null : parseInt(v))}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select or custom..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="custom">Custom</SelectItem>
                          {feeCategories.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("invoices.quantity")}</Label>
                      <Input type="number" min={1} className="h-8 text-xs" value={item.quantity} onChange={(e) => updateLineItem(idx, "quantity", parseInt(e.target.value) || 1)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2 space-y-1">
                      <Label className="text-xs">{t("invoices.description")} (EN) *</Label>
                      <Input className="h-8 text-xs" value={item.description} onChange={(e) => updateLineItem(idx, "description", e.target.value)} placeholder="Description..." />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("invoices.unitPrice")} (MXN) *</Label>
                      <Input type="number" step="0.01" className="h-8 text-xs" value={item.unitPrice} onChange={(e) => updateLineItem(idx, "unitPrice", e.target.value)} placeholder="0.00" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1 flex-1 mr-2">
                      <Label className="text-xs">Description (ES)</Label>
                      <Input className="h-7 text-xs" value={item.descriptionEs} onChange={(e) => updateLineItem(idx, "descriptionEs", e.target.value)} placeholder="Descripción en español..." />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-right min-w-16">
                        {formatMXNShort((parseFloat(item.unitPrice) || 0) * item.quantity)}
                      </span>
                      {lineItems.length > 1 && (
                        <Button variant="ghost" size="sm" onClick={() => removeLineItem(idx)} className="h-7 w-7 p-0 text-destructive hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <div className="text-right border-t pt-2">
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-xl font-bold">{formatMXNShort(total)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("invoices.notes")}</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : t("invoices.createInvoice")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Invoices() {
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const defaultParentId = params.get("parentId") ? parseInt(params.get("parentId")!) : undefined;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: invoices = [], refetch } = trpc.invoices.list.useQuery();
  const { data: parents = [] } = trpc.parents.list.useQuery();
  const { data: students = [] } = trpc.students.list.useQuery();
  const { data: feeCategories = [] } = trpc.fees.list.useQuery();

  const parentMap = Object.fromEntries(parents.map((p: any) => [p.id, p]));

  const filtered = invoices.filter((inv: any) => {
    const parent = parentMap[inv.parentId];
    const matchSearch = !search || inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      (parent && `${parent.firstName} ${parent.lastName}`.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const overdueCount = invoices.filter((inv: any) => inv.status === "overdue" || inv.status === "escalated").length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("invoices.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {invoices.length} total
            {overdueCount > 0 && <span className="text-red-600 font-medium"> · {overdueCount} overdue</span>}
          </p>
        </div>
        <CreateInvoiceDialog
          parents={parents}
          students={students}
          feeCategories={feeCategories}
          defaultParentId={defaultParentId}
          onSuccess={refetch}
        />
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by invoice # or parent..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No invoices found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((inv: any) => {
            const parent = parentMap[inv.parentId];
            const balance = parseFloat(inv.totalAmount) - parseFloat(inv.paidAmount ?? "0");
            const isDebt = inv.status === "overdue" || inv.status === "escalated";
            return (
              <div
                key={inv.id}
                className={`flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 cursor-pointer transition-colors ${isDebt ? "border-red-200 bg-red-50/20" : ""}`}
                onClick={() => setLocation(`/invoices/${inv.id}`)}
              >
                <div className="flex items-center gap-4 min-w-0">
                  {isDebt && <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 debt-indicator" />}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{inv.invoiceNumber}</p>
                      {inv.periodLabel && <span className="text-xs text-muted-foreground">({inv.periodLabel})</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {parent ? `${parent.firstName} ${parent.lastName}` : "Unknown"} · Due {new Date(inv.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatMXNShort(inv.totalAmount)}</p>
                    {balance > 0 && <p className="text-xs text-red-600">Balance: {formatMXNShort(balance)}</p>}
                  </div>
                  <StatusBadge status={inv.status} lang={language} />
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
