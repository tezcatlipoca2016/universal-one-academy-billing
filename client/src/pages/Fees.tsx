import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { formatMXNShort } from "@/lib/currency";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

function AddFeeDialog({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useLanguage();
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
            <Button onClick={() => createMutation.mutate({ name: form.name, nameEs: form.nameEs || null, type: form.type, defaultAmount: form.defaultAmount || null, description: form.description || null, descriptionEs: form.descriptionEs || null })} disabled={!form.name || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Fees() {
  const { t, language } = useLanguage();
  const { data: fees = [], refetch } = trpc.fees.list.useQuery();

  const grouped = FEE_TYPES.map((type) => ({
    ...type,
    items: fees.filter((f: any) => f.type === type.value),
  })).filter((g) => g.items.length > 0);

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
            <div key={fee.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[fee.type] ?? "bg-gray-100 text-gray-800"}`}>
                  {FEE_TYPES.find((t) => t.value === fee.type)?.label ?? fee.type}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm">{language === "es" && fee.nameEs ? fee.nameEs : fee.name}</p>
                  {fee.description && <p className="text-xs text-muted-foreground truncate">{language === "es" && fee.descriptionEs ? fee.descriptionEs : fee.description}</p>}
                </div>
              </div>
              {fee.defaultAmount && (
                <span className="font-semibold text-sm shrink-0 ml-2">{formatMXNShort(fee.defaultAmount)}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
