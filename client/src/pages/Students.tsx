import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Plus, Search, GraduationCap, ChevronRight, Award, Percent } from "lucide-react";
import { formatMXN } from "@/lib/currency";

const TUITION_BASE = 15000;

const TUITION_TIERS = [
  { value: "full",             label: "Full Tuition (No Discount)",  discount: 0,   amount: 15000 },
  { value: "discount_10",      label: "10% Discount — $13,500 MXN",  discount: 10,  amount: 13500 },
  { value: "discount_20",      label: "20% Discount — $12,000 MXN",  discount: 20,  amount: 12000 },
  { value: "discount_25",      label: "25% Discount — $11,250 MXN",  discount: 25,  amount: 11250 },
  { value: "discount_50",      label: "50% Discount — $7,500 MXN",   discount: 50,  amount: 7500  },
  { value: "discount_75",      label: "75% Discount — $3,750 MXN",   discount: 75,  amount: 3750  },
  { value: "full_scholarship", label: "Full Scholarship (100% — $0)",discount: 100, amount: 0     },
  { value: "custom",           label: "Custom Amount...",            discount: 0,   amount: 0     },
];

function getTierInfo(value: string) {
  return TUITION_TIERS.find((t) => t.value === value) ?? TUITION_TIERS[0];
}

function AddStudentDialog({ parents, onSuccess }: { parents: any[]; onSuccess: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    parentId: "",
    firstName: "",
    lastName: "",
    grade: "",
    tuitionTier: "full",
    notes: "",
  });
  const [customAmount, setCustomAmount] = useState("");

  const isCustom = form.tuitionTier === "custom";
  const selectedTier = getTierInfo(form.tuitionTier);
  // For custom tier, compute effective discount % against the 15,000 base
  const effectiveAmount = isCustom ? (parseFloat(customAmount) || 0) : selectedTier.amount;
  const effectiveDiscount = isCustom
    ? Math.max(0, Math.round(((TUITION_BASE - effectiveAmount) / TUITION_BASE) * 100))
    : selectedTier.discount;

  const createMutation = trpc.students.create.useMutation({
    onSuccess: () => {
      toast.success("Student added successfully");
      setOpen(false);
      setForm({ parentId: "", firstName: "", lastName: "", grade: "", tuitionTier: "full", notes: "" });
      setCustomAmount("");
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          {t("students.addStudent")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("students.addStudent")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Parent */}
          <div className="space-y-1.5">
            <Label>Parent *</Label>
            <Select value={form.parentId} onValueChange={(v) => setForm({ ...form, parentId: v })}>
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

          {/* Name */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>First Name *</Label>
              <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Last Name *</Label>
              <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
          </div>

          {/* Grade */}
          <div className="space-y-1.5">
            <Label>{t("students.grade")}</Label>
            <Input placeholder="e.g. 3rd, K, 10th" value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} />
          </div>

          <Separator />

          {/* Tuition Tier */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Percent className="h-3.5 w-3.5 text-primary" />
              Tuition Rate & Discount
            </Label>
            <Select value={form.tuitionTier} onValueChange={(v) => setForm({ ...form, tuitionTier: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TUITION_TIERS.map((tier) => (
                  <SelectItem key={tier.value} value={tier.value}>
                    {tier.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Custom amount input — shown only when Custom is selected */}
            {isCustom && (
              <div className="mt-2 space-y-1.5">
                <Label>Custom Monthly Amount (MXN) *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">$</span>
                  <Input
                    type="number"
                    min="0"
                    max="15000"
                    step="100"
                    placeholder="e.g. 8500"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="pl-7"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Enter the exact monthly tuition amount in Mexican Pesos.</p>
              </div>
            )}

            {/* Live preview */}
            <div className="mt-2 p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Base monthly tuition:</span>
                <span className="font-medium">{formatMXN(TUITION_BASE)}</span>
              </div>
              {effectiveDiscount > 0 && (
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Discount ({effectiveDiscount}%):</span>
                  <span className="font-medium text-green-600">
                    − {formatMXN(TUITION_BASE - effectiveAmount)}
                  </span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Monthly amount due:</span>
                <span className={`text-lg font-bold ${
                  effectiveAmount === 0 && (isCustom ? customAmount !== "" : true)
                    ? "text-green-600"
                    : "text-primary"
                }`}>
                  {isCustom
                    ? (customAmount === "" ? "Enter amount above" : (effectiveAmount === 0 ? "FREE (Scholarship)" : formatMXN(effectiveAmount)))
                    : (effectiveAmount === 0 ? "FREE (Scholarship)" : formatMXN(effectiveAmount))
                  }
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button
              onClick={() =>
                createMutation.mutate({
                  parentId: parseInt(form.parentId),
                  firstName: form.firstName,
                  lastName: form.lastName,
                  grade: form.grade || null,
                  // Map custom -> full tier in DB, store the actual amount
                  tuitionTier: isCustom ? "full" : form.tuitionTier as any,
                  discountPercent: effectiveDiscount,
                  monthlyTuitionAmount: effectiveAmount,
                  isScholarship: form.tuitionTier === "full_scholarship" || (isCustom && effectiveAmount === 0),
                })
              }
              disabled={
                !form.parentId || !form.firstName || !form.lastName ||
                (isCustom && customAmount === "") ||
                createMutation.isPending
              }
            >
              {createMutation.isPending ? "Saving..." : t("common.save")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Students() {
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [filterTier, setFilterTier] = useState("all");

  const { data: students = [], refetch } = trpc.students.list.useQuery();
  const { data: parents = [] } = trpc.parents.list.useQuery();

  const parentMap = Object.fromEntries(parents.map((p: any) => [p.id, p]));

  const filtered = (students as any[]).filter((s) => {
    const matchSearch = !search || `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase());
    const matchTier = filterTier === "all" || s.tuitionTier === filterTier;
    return matchSearch && matchTier;
  });

  const scholarshipCount = (students as any[]).filter((s) => s.isScholarship).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("students.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {students.length} enrolled · {scholarshipCount} on scholarship
          </p>
        </div>
        <AddStudentDialog parents={parents} onSuccess={refetch} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterTier} onValueChange={setFilterTier}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by tier..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Tuition Tiers</SelectItem>
            {TUITION_TIERS.map((tier) => (
              <SelectItem key={tier.value} value={tier.value}>
                {tier.label.split(" — ")[0]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <GraduationCap className="h-10 w-10 mx-auto mb-3 opacity-30" />
            No students found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((student: any) => {
            const parent = parentMap[student.parentId];
            const tier = getTierInfo(student.tuitionTier ?? "full");
            return (
              <div
                key={student.id}
                className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => setLocation(`/parents/${student.parentId}`)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                    {student.firstName[0]}{student.lastName[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{student.firstName} {student.lastName}</p>
                      {student.isScholarship && (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-xs gap-1">
                          <Award className="h-3 w-3" />
                          Scholarship
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {student.grade ? `Grade ${student.grade}` : "No grade"} ·{" "}
                      Parent: {parent ? `${parent.firstName} ${parent.lastName}` : "Unknown"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {/* Tuition tier pill */}
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-xs text-muted-foreground">Monthly Tuition</span>
                    <div className="flex items-center gap-1.5">
                      {tier.discount > 0 && (
                        <Badge variant="outline" className="text-xs text-green-700 border-green-300">
                          {tier.discount}% off
                        </Badge>
                      )}
                      <span className={`text-sm font-bold ${tier.amount === 0 ? "text-green-600" : "text-foreground"}`}>
                        {tier.amount === 0 ? "FREE" : formatMXN(tier.amount)}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={student.status} lang={language} />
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
