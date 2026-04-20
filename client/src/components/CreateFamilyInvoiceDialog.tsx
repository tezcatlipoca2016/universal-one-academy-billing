import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "sonner";
import { Plus, Trash2, Users, ChevronDown, ChevronUp } from "lucide-react";
import { formatMXNShort } from "@/lib/currency";

const FEE_TYPES = [
  { value: "tuition", label: "Tuition" },
  { value: "books", label: "Books" },
  { value: "digital_inscription", label: "Digital Inscription" },
  { value: "physical_inscription", label: "Physical Inscription" },
  { value: "damaged_property", label: "Damaged Property" },
  { value: "misc", label: "Miscellaneous" },
  { value: "custom_fee", label: "✏️ Custom Fee" },
];

interface StudentLineItem {
  feeType?: string;
  feeCategoryId?: number | null;
  description: string;
  descriptionEs: string;
  quantity: number;
  unitPrice: string;
}

interface StudentGroup {
  studentId: number;
  studentName: string;
  lineItems: StudentLineItem[];
  expanded: boolean;
}

interface Props {
  parents: any[];
  students: any[];
  feeCategories: any[];
  onSuccess: () => void;
}

export function CreateFamilyInvoiceDialog({ parents, students, feeCategories, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [parentId, setParentId] = useState<string>("");
  const [dueDate, setDueDate] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [studentGroups, setStudentGroups] = useState<StudentGroup[]>([]);

  const utils = trpc.useUtils();
  const createMutation = trpc.invoices.createFamilyInvoice.useMutation({
    onSuccess: (data) => {
      toast.success(`Family invoice ${data.invoiceNumber} created successfully`);
      utils.invoices.list.invalidate();
      utils.dashboard.summary.invalidate();
      setOpen(false);
      resetForm();
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const childrenOfParent = useMemo(() => {
    if (!parentId) return [];
    return students.filter((s: any) => s.parentId === parseInt(parentId) && s.status !== "inactive");
  }, [parentId, students]);

  function resetForm() {
    setParentId("");
    setDueDate("");
    setPeriodLabel("");
    setNotes("");
    setStudentGroups([]);
  }

  function handleParentChange(val: string) {
    setParentId(val);
    // Auto-populate all active children with an empty line item each
    const children = students.filter((s: any) => s.parentId === parseInt(val) && s.status !== "inactive");
    setStudentGroups(
      children.map((child: any) => ({
        studentId: child.id,
        studentName: `${child.firstName} ${child.lastName}`,
        expanded: true,
        lineItems: [{ description: "", descriptionEs: "", quantity: 1, unitPrice: "", feeType: "tuition", feeCategoryId: null }],
      }))
    );
  }

  function toggleExpand(idx: number) {
    setStudentGroups((prev) => prev.map((g, i) => i === idx ? { ...g, expanded: !g.expanded } : g));
  }

  function addLineItem(groupIdx: number) {
    setStudentGroups((prev) =>
      prev.map((g, i) =>
        i === groupIdx
          ? { ...g, lineItems: [...g.lineItems, { description: "", descriptionEs: "", quantity: 1, unitPrice: "", feeType: "tuition", feeCategoryId: null }] }
          : g
      )
    );
  }

  function removeLineItem(groupIdx: number, itemIdx: number) {
    setStudentGroups((prev) =>
      prev.map((g, i) =>
        i === groupIdx ? { ...g, lineItems: g.lineItems.filter((_, j) => j !== itemIdx) } : g
      )
    );
  }

  function updateLineItem(groupIdx: number, itemIdx: number, field: keyof StudentLineItem, value: any) {
    setStudentGroups((prev) =>
      prev.map((g, i) => {
        if (i !== groupIdx) return g;
        const updated = g.lineItems.map((item, j) => {
          if (j !== itemIdx) return item;
          if (field === "feeType") {
            if (value === "custom_fee") {
              return { ...item, feeType: "custom_fee", feeCategoryId: null, description: "", descriptionEs: "" };
            }
            const cat = feeCategories.find((c: any) => c.id === parseInt(value.replace("category_", "")));
            if (cat) {
              return { ...item, feeType: value, feeCategoryId: cat.id, description: cat.name, descriptionEs: cat.nameEs ?? cat.name, unitPrice: cat.defaultAmount ?? item.unitPrice };
            }
            const ft = FEE_TYPES.find((f) => f.value === value);
            return { ...item, feeType: value, feeCategoryId: null, description: ft?.label ?? "" };
          }
          return { ...item, [field]: value };
        });
        return { ...g, lineItems: updated };
      })
    );
  }

  const grandTotal = studentGroups.reduce((sum, group) => {
    return sum + group.lineItems.reduce((s, item) => s + (parseFloat(item.unitPrice) || 0) * item.quantity, 0);
  }, 0);

  function handleSubmit() {
    if (!parentId) return toast.error("Please select a parent");
    if (!dueDate) return toast.error("Please set a due date");
    if (studentGroups.length === 0) return toast.error("No children found for this parent");
    for (const group of studentGroups) {
      for (const item of group.lineItems) {
        if (!item.description) return toast.error(`Missing description for ${group.studentName}`);
        if (!item.unitPrice || parseFloat(item.unitPrice) <= 0) return toast.error(`Invalid price for ${group.studentName}`);
      }
    }
    createMutation.mutate({
      parentId: parseInt(parentId),
      dueDate: new Date(dueDate),
      periodLabel: periodLabel || null,
      notes: notes || null,
      students: studentGroups.map((g) => ({
        studentId: g.studentId,
        studentName: g.studentName,
        lineItems: g.lineItems.map((item) => ({
          feeCategoryId: item.feeCategoryId ?? null,
          description: item.description,
          descriptionEs: item.descriptionEs || null,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      })),
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-violet-200 text-violet-700 hover:bg-violet-50">
          <Users className="h-4 w-4" />
          Family Invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-violet-600" />
            Create Family Invoice
          </DialogTitle>
          <p className="text-sm text-muted-foreground">One invoice for all children under a single parent</p>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Parent + Date row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Parent *</Label>
              <Select value={parentId} onValueChange={handleParentChange}>
                <SelectTrigger><SelectValue placeholder="Select parent..." /></SelectTrigger>
                <SelectContent>
                  {parents.map((p: any) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Due Date *</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Period Label</Label>
              <Input placeholder="e.g. May 2025, Q2 2025" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input placeholder="Optional notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>

          {/* Children groups */}
          {parentId && childrenOfParent.length === 0 && (
            <div className="text-center py-6 text-muted-foreground text-sm border rounded-lg bg-muted/30">
              No active students found for this parent.
            </div>
          )}

          {studentGroups.map((group, groupIdx) => {
            const groupTotal = group.lineItems.reduce((s, item) => s + (parseFloat(item.unitPrice) || 0) * item.quantity, 0);
            return (
              <div key={group.studentId} className="border rounded-lg overflow-hidden">
                {/* Child header */}
                <div
                  className="flex items-center justify-between px-4 py-3 bg-violet-50 cursor-pointer hover:bg-violet-100 transition-colors"
                  onClick={() => toggleExpand(groupIdx)}
                >
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-violet-200 flex items-center justify-center text-violet-700 font-bold text-xs">
                      {group.studentName.charAt(0)}
                    </div>
                    <span className="font-semibold text-sm text-violet-900">{group.studentName}</span>
                    <span className="text-xs text-violet-600 bg-violet-100 px-2 py-0.5 rounded-full">
                      {group.lineItems.length} item{group.lineItems.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-violet-800">{formatMXNShort(groupTotal)}</span>
                    {group.expanded ? <ChevronUp className="h-4 w-4 text-violet-600" /> : <ChevronDown className="h-4 w-4 text-violet-600" />}
                  </div>
                </div>

                {/* Line items */}
                {group.expanded && (
                  <div className="p-3 space-y-2">
                    {group.lineItems.map((item, itemIdx) => (
                      <div key={itemIdx} className="border rounded-md p-3 space-y-2 bg-card">
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2 space-y-1">
                            <Label className="text-xs">Fee Type</Label>
                            <Select
                              value={item.feeType || (item.feeCategoryId ? `category_${item.feeCategoryId}` : "tuition")}
                              onValueChange={(v) => updateLineItem(groupIdx, itemIdx, "feeType", v)}
                            >
                              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {FEE_TYPES.map((ft) => <SelectItem key={ft.value} value={ft.value}>{ft.label}</SelectItem>)}
                                {feeCategories.length > 0 && (
                                  <>
                                    <div className="px-2 py-1 text-xs text-muted-foreground font-medium border-t mt-1 pt-2">Saved Categories</div>
                                    {feeCategories.map((c: any) => <SelectItem key={c.id} value={`category_${c.id}`}>{c.name}</SelectItem>)}
                                  </>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Qty</Label>
                            <Input
                              type="number"
                              min={1}
                              className="h-8 text-xs"
                              value={item.quantity}
                              onChange={(e) => updateLineItem(groupIdx, itemIdx, "quantity", parseInt(e.target.value) || 1)}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2 space-y-1">
                            <Label className="text-xs">Description (EN) *</Label>
                            <Input
                              className="h-8 text-xs"
                              value={item.description}
                              onChange={(e) => updateLineItem(groupIdx, itemIdx, "description", e.target.value)}
                              placeholder="Description..."
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Unit Price (MXN) *</Label>
                            <Input
                              type="number"
                              step="0.01"
                              className="h-8 text-xs"
                              value={item.unitPrice}
                              onChange={(e) => updateLineItem(groupIdx, itemIdx, "unitPrice", e.target.value)}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex-1 mr-2 space-y-1">
                            <Label className="text-xs">Description (ES)</Label>
                            <Input
                              className="h-7 text-xs"
                              value={item.descriptionEs}
                              onChange={(e) => updateLineItem(groupIdx, itemIdx, "descriptionEs", e.target.value)}
                              placeholder="Descripción en español..."
                            />
                          </div>
                          {group.lineItems.length > 1 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-destructive hover:text-destructive mt-4"
                              onClick={() => removeLineItem(groupIdx, itemIdx)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 h-7 text-xs w-full"
                      onClick={() => addLineItem(groupIdx)}
                    >
                      <Plus className="h-3 w-3" />
                      Add Fee for {group.studentName.split(" ")[0]}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Grand total */}
          {studentGroups.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3 bg-muted/50 rounded-lg border">
              <span className="font-semibold text-sm">Family Invoice Total</span>
              <span className="text-lg font-bold text-violet-700">{formatMXNShort(grandTotal)}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => { setOpen(false); resetForm(); }}>Cancel</Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || studentGroups.length === 0}
              className="gap-1.5 bg-violet-600 hover:bg-violet-700"
            >
              <Users className="h-3.5 w-3.5" />
              {createMutation.isPending ? "Creating..." : "Create Family Invoice"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
