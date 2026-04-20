import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { formatMXNShort } from "@/lib/currency";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
import { toast } from "sonner";
import { Plus, Tag, Pencil, Trash2 } from "lucide-react";

const FEE_TYPES = [
  { value: "tuition", label: "Tuition" },
  { value: "books", label: "Books" },
  { value: "digital_inscription", label: "Digital Inscription" },
  { value: "physical_inscription", label: "Physical Inscription" },
  { value: "damaged_property", label: "Damaged Property" },
  { value: "misc", label: "Miscellaneous" },
];

const TYPE_COLORS: Record<string, string> = {
  tuition: "bg-blue-100 text-blue-800",
  books: "bg-green-100 text-green-800",
  digital_inscription: "bg-purple-100 text-purple-800",
  physical_inscription: "bg-indigo-100 text-indigo-800",
  damaged_property: "bg-red-100 text-red-800",
  misc: "bg-gray-100 text-gray-800",
};

// ─── Add Fee Dialog ────────────────────────────────────────────────────────────
function AddFeeDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", nameEs: "", type: "tuition" as any, defaultAmount: "", description: "", descriptionEs: "" });

  const createMutation = trpc.fees.create.useMutation({
    onSuccess: () => {
      toast.success("Fee category added");
      setOpen(false);
      setForm({ name: "", nameEs: "", type: "tuition", defaultAmount: "", description: "", descriptionEs: "" });
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="h-4 w-4" />Add Fee Category</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Add Fee Category</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name (EN) *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Name (ES)</Label>
              <Input value={form.nameEs} onChange={(e) => setForm({ ...form, nameEs: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type *</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FEE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Default Amount (MXN)</Label>
              <Input type="number" step="0.01" value={form.defaultAmount} onChange={(e) => setForm({ ...form, defaultAmount: e.target.value })} placeholder="0.00" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description (EN)</Label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Description (ES)</Label>
            <Textarea rows={2} value={form.descriptionEs} onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() => createMutation.mutate({ name: form.name, nameEs: form.nameEs || null, type: form.type, defaultAmount: form.defaultAmount || null, description: form.description || null, descriptionEs: form.descriptionEs || null })}
              disabled={!form.name || createMutation.isPending}
            >
              {createMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Edit Fee Dialog ───────────────────────────────────────────────────────────
function EditFeeDialog({ fee, onSuccess }: { fee: any; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: fee.name ?? "",
    nameEs: fee.nameEs ?? "",
    type: fee.type ?? "misc",
    defaultAmount: fee.defaultAmount ?? "",
    description: fee.description ?? "",
    descriptionEs: fee.descriptionEs ?? "",
  });

  const updateMutation = trpc.fees.update.useMutation({
    onSuccess: () => {
      toast.success("Fee category updated");
      setOpen(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => {
      if (v) setForm({ name: fee.name ?? "", nameEs: fee.nameEs ?? "", type: fee.type ?? "misc", defaultAmount: fee.defaultAmount ?? "", description: fee.description ?? "", descriptionEs: fee.descriptionEs ?? "" });
      setOpen(v);
    }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={(e) => e.stopPropagation()}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader><DialogTitle>Edit Fee Category</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name (EN) *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Name (ES)</Label>
              <Input value={form.nameEs} onChange={(e) => setForm({ ...form, nameEs: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type *</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FEE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Default Amount (MXN)</Label>
              <Input type="number" step="0.01" value={form.defaultAmount} onChange={(e) => setForm({ ...form, defaultAmount: e.target.value })} placeholder="0.00" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description (EN)</Label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Description (ES)</Label>
            <Textarea rows={2} value={form.descriptionEs} onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() => updateMutation.mutate({ id: fee.id, data: { name: form.name, nameEs: form.nameEs || null, type: form.type as any, defaultAmount: form.defaultAmount || null, description: form.description || null, descriptionEs: form.descriptionEs || null } })}
              disabled={!form.name || updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function Fees() {
  const { language } = useLanguage();
  const { data: fees = [], refetch } = trpc.fees.list.useQuery();
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const deleteMutation = trpc.fees.delete.useMutation({
    onSuccess: () => {
      toast.success("Fee category deleted");
      setDeleteTarget(null);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Fee Categories</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{fees.length} categories configured</p>
        </div>
        <AddFeeDialog onSuccess={refetch} />
      </div>

      {fees.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Tag className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No fee categories yet. Add your first one to start creating invoices.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fees.map((fee: any) => (
            <div key={fee.id} className="flex items-center justify-between p-4 rounded-lg border bg-card group">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className={`px-2 py-0.5 rounded text-xs font-medium shrink-0 ${TYPE_COLORS[fee.type] ?? "bg-gray-100 text-gray-800"}`}>
                  {FEE_TYPES.find((t) => t.value === fee.type)?.label ?? fee.type}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm">{language === "es" && fee.nameEs ? fee.nameEs : fee.name}</p>
                  {fee.description && (
                    <p className="text-xs text-muted-foreground truncate">
                      {language === "es" && fee.descriptionEs ? fee.descriptionEs : fee.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0 ml-2">
                {fee.defaultAmount && (
                  <span className="font-semibold text-sm mr-2">{formatMXNShort(fee.defaultAmount)}</span>
                )}
                {/* Edit button */}
                <EditFeeDialog fee={fee} onSuccess={refetch} />
                {/* Delete button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => setDeleteTarget(fee)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Fee Category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.name}</strong>. Any invoices that already use this category will not be affected, but it will no longer be available for new invoices.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteMutation.mutate({ id: deleteTarget.id })}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
