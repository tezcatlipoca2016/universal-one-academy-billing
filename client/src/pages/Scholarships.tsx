import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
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
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Award,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Mail,
  MessageSquare,
  ChevronRight,
  Clock,
  BookOpen,
  TrendingDown,
  Calendar,
  User,
  Clipboard,
} from "lucide-react";
import { formatMXN } from "@/lib/currency";

const TUITION_TIERS = [
  { value: "full",             label: "Full Tuition",           discount: 0,   amount: 15000 },
  { value: "discount_10",      label: "10% Discount",           discount: 10,  amount: 13500 },
  { value: "discount_20",      label: "20% Discount",           discount: 20,  amount: 12000 },
  { value: "discount_25",      label: "25% Discount",           discount: 25,  amount: 11250 },
  { value: "discount_30",      label: "30% Discount",           discount: 30,  amount: 10500 },
  { value: "discount_40",      label: "40% Discount",           discount: 40,  amount: 9000  },
  { value: "discount_50",      label: "50% Discount",           discount: 50,  amount: 7500  },
  { value: "discount_60",      label: "60% Discount",           discount: 60,  amount: 6000  },
  { value: "discount_75",      label: "75% Discount",           discount: 75,  amount: 3750  },
  { value: "discount_80",      label: "80% Discount",           discount: 80,  amount: 3000  },
  { value: "discount_85",      label: "85% Discount",           discount: 85,  amount: 2250  },
  { value: "discount_90",      label: "90% Discount",           discount: 90,  amount: 1500  },
  { value: "full_scholarship", label: "Full Scholarship (100%)",discount: 100, amount: 0     },
  { value: "custom",           label: "Custom Amount",          discount: -1,  amount: -1    },
];

const VIOLATION_TYPES = [
  { value: "late_payment",           label: "Late Payment",                  icon: Clock,        color: "text-orange-600" },
  { value: "non_payment_inscription",label: "Non-Payment of Inscription",    icon: Clipboard,    color: "text-red-600" },
  { value: "non_payment_books",      label: "Non-Payment of Books",          icon: BookOpen,     color: "text-red-500" },
  { value: "excessive_tardiness",    label: "Excessive Tardiness",           icon: Clock,        color: "text-yellow-600" },
  { value: "low_academic_production",label: "Low Academic Production",       icon: TrendingDown, color: "text-purple-600" },
  { value: "behavioral_issue",       label: "Behavioral Issue",              icon: AlertTriangle,color: "text-red-700" },
  { value: "attendance",             label: "Attendance Issues",             icon: Calendar,     color: "text-blue-600" },
  { value: "other",                  label: "Other",                         icon: AlertTriangle,color: "text-gray-600" },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  active:     { label: "Active",     color: "bg-green-100 text-green-800 border-green-300" },
  warning:    { label: "Warning",    color: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  probation:  { label: "Probation",  color: "bg-orange-100 text-orange-800 border-orange-300" },
  revoked:    { label: "Revoked",    color: "bg-red-100 text-red-800 border-red-300" },
  expired:    { label: "Expired",    color: "bg-gray-100 text-gray-600 border-gray-300" },
};

const SEVERITY_CONFIG: Record<string, { label: string; color: string }> = {
  minor:    { label: "Minor",    color: "bg-blue-100 text-blue-700 border-blue-300" },
  moderate: { label: "Moderate", color: "bg-yellow-100 text-yellow-700 border-yellow-300" },
  major:    { label: "Major",    color: "bg-orange-100 text-orange-700 border-orange-300" },
  critical: { label: "Critical", color: "bg-red-100 text-red-700 border-red-300" },
};

// ─── Add Scholarship Dialog ───────────────────────────────────────────────────
function AddScholarshipDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    parentId: "",
    name: "",
    tuitionTier: "full_scholarship",
    customAmount: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    conditions: "",
    notes: "",
  });

  const { data: students = [] } = trpc.students.list.useQuery();
  const { data: parents = [] } = trpc.parents.list.useQuery();
  const selectedTier = TUITION_TIERS.find((t) => t.value === form.tuitionTier) ?? TUITION_TIERS[12];
  const isCustom = form.tuitionTier === "custom";
  const customAmountNum = parseFloat(form.customAmount) || 0;
  const effectiveAmount = isCustom ? customAmountNum : selectedTier.amount;
  const effectiveDiscount = isCustom
    ? customAmountNum > 0 ? Math.round((1 - customAmountNum / 15000) * 100) : 0
    : selectedTier.discount;

  const createMutation = trpc.scholarships.create.useMutation({
    onSuccess: () => {
      toast.success("Scholarship created successfully");
      setOpen(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Scholarship
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Grant New Scholarship</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Scholarship Name *</Label>
            <Input
              placeholder="e.g. Merit Scholarship 2025"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Student *</Label>
              <Select value={form.studentId} onValueChange={(v) => {
                const student = (students as any[]).find((s) => String(s.id) === v);
                setForm({ ...form, studentId: v, parentId: student ? String(student.parentId) : form.parentId });
              }}>
                <SelectTrigger><SelectValue placeholder="Select student..." /></SelectTrigger>
                <SelectContent>
                  {(students as any[]).map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.firstName} {s.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Parent *</Label>
              <Select value={form.parentId} onValueChange={(v) => setForm({ ...form, parentId: v })}>
                <SelectTrigger><SelectValue placeholder="Select parent..." /></SelectTrigger>
                <SelectContent>
                  {(parents as any[]).map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Tuition Tier / Discount Rate *</Label>
            <Select value={form.tuitionTier} onValueChange={(v) => setForm({ ...form, tuitionTier: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TUITION_TIERS.map((tier) => (
                  <SelectItem key={tier.value} value={tier.value}>
                    {tier.label} — {tier.discount}% off ({tier.amount === 0 ? "FREE" : formatMXN(tier.amount)}/mo)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isCustom && (
              <div className="mt-2 space-y-1">
                <Label>Custom Monthly Amount (MXN) *</Label>
                <Input
                  type="number"
                  min="0"
                  max="15000"
                  step="50"
                  placeholder="e.g. 8500"
                  value={form.customAmount}
                  onChange={(e) => setForm({ ...form, customAmount: e.target.value })}
                />
              </div>
            )}
            <div className="p-3 rounded-lg bg-muted/50 border text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Monthly amount due:</span>
                <span className={`font-bold ${effectiveAmount === 0 ? "text-green-600" : "text-primary"}`}>
                  {effectiveAmount === 0 ? "FREE (Full Scholarship)" : isCustom && !form.customAmount ? "Enter amount above" : formatMXN(effectiveAmount)}
                </span>
              </div>
              {effectiveDiscount > 0 && (
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Discount applied:</span>
                  <span className="font-medium text-amber-600">
                    {effectiveDiscount}% off — saving {formatMXN(15000 - effectiveAmount)}/mo
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start Date *</Label>
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>End Date (optional)</Label>
              <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Scholarship Conditions</Label>
            <Textarea
              placeholder="e.g. Maintain GPA above 3.0, no behavioral violations, timely payment of inscription and book fees..."
              value={form.conditions}
              onChange={(e) => setForm({ ...form, conditions: e.target.value })}
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Internal Notes</Label>
            <Textarea
              placeholder="Staff notes about this scholarship..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() =>
                createMutation.mutate({
                  studentId: parseInt(form.studentId),
                  parentId: parseInt(form.parentId),
                  name: form.name,
                  tuitionTier: form.tuitionTier as any,
                  discountPercent: effectiveDiscount,
                  monthlyAmount: effectiveAmount >= 0 ? effectiveAmount : undefined,
                  startDate: form.startDate,
                  endDate: form.endDate || undefined,
                  conditions: form.conditions || undefined,
                  notes: form.notes || undefined,
                })
              }
              disabled={!form.studentId || !form.parentId || !form.name || createMutation.isPending}
            >
              {createMutation.isPending ? "Saving..." : "Grant Scholarship"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Log Violation Dialog ─────────────────────────────────────────────────────
function LogViolationDialog({
  scholarshipId,
  studentId,
  parentId,
  studentName,
  onSuccess,
}: {
  scholarshipId: number;
  studentId: number;
  parentId: number;
  studentName: string;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    violationType: "late_payment",
    severity: "minor",
    description: "",
    warningEmailLanguage: "en",
  });

  const logMutation = trpc.scholarships.logViolation.useMutation({
    onSuccess: () => {
      toast.success("Violation logged successfully");
      setOpen(false);
      setForm({ violationType: "late_payment", severity: "minor", description: "", warningEmailLanguage: "en" });
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const violationInfo = VIOLATION_TYPES.find((v) => v.value === form.violationType);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-orange-600 border-orange-300 hover:bg-orange-50">
          <AlertTriangle className="h-3.5 w-3.5" />
          Log Violation
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log Scholarship Violation</DialogTitle>
          <p className="text-sm text-muted-foreground">Student: <strong>{studentName}</strong></p>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Violation Type *</Label>
            <Select value={form.violationType} onValueChange={(v) => setForm({ ...form, violationType: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {VIOLATION_TYPES.map((vt) => (
                  <SelectItem key={vt.value} value={vt.value}>{vt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Severity *</Label>
            <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="minor">Minor</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="major">Major — auto-escalates to Warning</SelectItem>
                <SelectItem value="critical">Critical — auto-escalates to Probation</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Description *</Label>
            <Textarea
              placeholder="Describe the violation in detail..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Warning Email Language</Label>
            <Select value={form.warningEmailLanguage} onValueChange={(v) => setForm({ ...form, warningEmailLanguage: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Español</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(form.severity === "major" || form.severity === "critical") && (
            <div className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-sm text-orange-700">
              <AlertTriangle className="h-4 w-4 inline mr-1.5" />
              This severity will automatically escalate the scholarship status.
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() =>
                logMutation.mutate({
                  scholarshipId,
                  studentId,
                  parentId,
                  violationType: form.violationType as any,
                  severity: form.severity as any,
                  description: form.description,
                  warningEmailLanguage: form.warningEmailLanguage as any,
                })
              }
              disabled={!form.description || logMutation.isPending}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {logMutation.isPending ? "Logging..." : "Log Violation"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Warning Email Preview Dialog ─────────────────────────────────────────────
function WarningEmailDialog({ violationId, studentName }: { violationId: number; studentName: string }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<"en" | "es">("en");
  const [copied, setCopied] = useState(false);

  const { data: emailData, isLoading } = trpc.scholarships.generateWarningEmail.useQuery(
    { violationId, language },
    { enabled: open }
  );

  const markSentMutation = trpc.scholarships.markWarningSent.useMutation({
    onSuccess: () => {
      toast.success("Warning email marked as sent");
      setOpen(false);
    },
  });

  const handleCopy = () => {
    if (!emailData) return;
    const text = `Subject: ${emailData.subject}\n\n${emailData.body}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Mail className="h-3.5 w-3.5" />
          Warning Email
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Warning Email — {studentName}</DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mb-4">
          <Button
            variant={language === "en" ? "default" : "outline"}
            size="sm"
            onClick={() => setLanguage("en")}
          >
            English
          </Button>
          <Button
            variant={language === "es" ? "default" : "outline"}
            size="sm"
            onClick={() => setLanguage("es")}
          >
            Español
          </Button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-muted-foreground">Generating email...</div>
        ) : emailData ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <div className="p-3 rounded-lg bg-muted/50 border text-sm font-medium">
                {emailData.subject}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Body</Label>
              <div className="p-4 rounded-lg bg-muted/50 border text-sm whitespace-pre-wrap font-mono leading-relaxed">
                {emailData.body}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm">
              <p className="font-medium text-blue-800 mb-1">Recipient Details</p>
              <p className="text-blue-700">Parent: {emailData.parentName}</p>
              {emailData.parentEmail && <p className="text-blue-700">Email: {emailData.parentEmail}</p>}
              {emailData.parentWhatsapp && <p className="text-blue-700">WhatsApp: {emailData.parentWhatsapp}</p>}
            </div>

            <div className="flex justify-between gap-2">
              <Button variant="outline" onClick={handleCopy} className="gap-1.5">
                <Clipboard className="h-4 w-4" />
                {copied ? "Copied!" : "Copy to Clipboard"}
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                <Button
                  onClick={() =>
                    markSentMutation.mutate({
                      violationId,
                      language,
                      content: `Subject: ${emailData.subject}\n\n${emailData.body}`,
                    })
                  }
                  disabled={markSentMutation.isPending}
                  className="gap-1.5"
                >
                  <CheckCircle className="h-4 w-4" />
                  Mark as Sent
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// ─── Scholarship Detail Card ──────────────────────────────────────────────────
function ScholarshipCard({ scholarship, onRefetch }: { scholarship: any; onRefetch: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const statusCfg = STATUS_CONFIG[scholarship.scholarship.status] ?? STATUS_CONFIG.active;
  const tier = TUITION_TIERS.find((t) => t.value === scholarship.scholarship.tuitionTier) ?? TUITION_TIERS[6];
  const studentName = `${scholarship.student?.firstName ?? ""} ${scholarship.student?.lastName ?? ""}`.trim();
  const parentName = `${scholarship.parent?.firstName ?? ""} ${scholarship.parent?.lastName ?? ""}`.trim();

  const { data: detail, refetch: refetchDetail } = trpc.scholarships.getById.useQuery(
    { id: scholarship.scholarship.id },
    { enabled: expanded }
  );

  const updateStatusMutation = trpc.scholarships.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Scholarship status updated");
      onRefetch();
      refetchDetail();
    },
    onError: (err) => toast.error(err.message),
  });

  const resolveViolationMutation = trpc.scholarships.resolveViolation.useMutation({
    onSuccess: () => {
      toast.success("Violation resolved");
      refetchDetail();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Card className={`border-l-4 ${scholarship.scholarship.status === "active" ? "border-l-green-500" : scholarship.scholarship.status === "warning" ? "border-l-yellow-500" : scholarship.scholarship.status === "probation" ? "border-l-orange-500" : "border-l-red-500"}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
              <Award className="h-5 w-5 text-amber-600" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-sm">{studentName}</p>
                <Badge className={`text-xs border ${statusCfg.color}`}>{statusCfg.label}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{scholarship.scholarship.name}</p>
              <p className="text-xs text-muted-foreground">Parent: {parentName}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs text-muted-foreground">Monthly Tuition</p>
              <p className={`text-sm font-bold ${tier.amount === 0 ? "text-green-600" : "text-primary"}`}>
                {tier.amount === 0 ? "FREE" : formatMXN(tier.amount)}
              </p>
              {tier.discount > 0 && (
                <p className="text-xs text-green-600">{tier.discount}% discount</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="gap-1"
            >
              {expanded ? "Collapse" : "Details"}
              <ChevronRight className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-90" : ""}`} />
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 space-y-4 border-t pt-4">
            {/* Scholarship info */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Start Date</p>
                <p className="font-medium">{new Date(scholarship.scholarship.startDate).toLocaleDateString()}</p>
              </div>
              {scholarship.scholarship.endDate && (
                <div>
                  <p className="text-xs text-muted-foreground">End Date</p>
                  <p className="font-medium">{new Date(scholarship.scholarship.endDate).toLocaleDateString()}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">Tier</p>
                <p className="font-medium">{tier.label}</p>
              </div>
            </div>

            {scholarship.scholarship.conditions && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Conditions</p>
                <p className="text-sm bg-muted/50 rounded p-2">{scholarship.scholarship.conditions}</p>
              </div>
            )}

            {/* Status controls */}
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-muted-foreground">Change Status:</span>
              {["active", "warning", "probation", "revoked"].map((s) => (
                <Button
                  key={s}
                  variant="outline"
                  size="sm"
                  className={`text-xs h-7 ${scholarship.scholarship.status === s ? "bg-primary text-primary-foreground" : ""}`}
                  onClick={() => updateStatusMutation.mutate({ id: scholarship.scholarship.id, status: s as any })}
                  disabled={scholarship.scholarship.status === s || updateStatusMutation.isPending}
                >
                  {STATUS_CONFIG[s]?.label}
                </Button>
              ))}
            </div>

            {/* Log violation */}
            <div className="flex gap-2">
              <LogViolationDialog
                scholarshipId={scholarship.scholarship.id}
                studentId={scholarship.scholarship.studentId}
                parentId={scholarship.scholarship.parentId}
                studentName={studentName}
                onSuccess={() => { onRefetch(); refetchDetail(); }}
              />
            </div>

            {/* Violations log */}
            {detail && detail.violations.length > 0 && (
              <div>
                <p className="text-sm font-semibold mb-2">Violation History ({detail.violations.length})</p>
                <div className="space-y-2">
                  {detail.violations.map((v: any) => {
                    const vType = VIOLATION_TYPES.find((vt) => vt.value === v.violationType);
                    const sevCfg = SEVERITY_CONFIG[v.severity] ?? SEVERITY_CONFIG.minor;
                    const VIcon = vType?.icon ?? AlertTriangle;
                    return (
                      <div key={v.id} className={`p-3 rounded-lg border text-sm ${v.resolvedAt ? "bg-green-50 border-green-200 opacity-75" : "bg-red-50 border-red-200"}`}>
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <VIcon className={`h-4 w-4 ${vType?.color ?? "text-gray-600"}`} />
                            <span className="font-medium">{vType?.label ?? v.violationType}</span>
                            <Badge className={`text-xs border ${sevCfg.color}`}>{sevCfg.label}</Badge>
                            {v.resolvedAt && (
                              <Badge className="text-xs bg-green-100 text-green-700 border-green-300">Resolved</Badge>
                            )}
                            {v.warningEmailSent && (
                              <Badge className="text-xs bg-blue-100 text-blue-700 border-blue-300">
                                <Mail className="h-3 w-3 mr-1" />Email Sent
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {new Date(v.occurredAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{v.description}</p>
                        {v.resolvedAt && v.resolvedNotes && (
                          <p className="text-xs text-green-700 mt-1">Resolution: {v.resolvedNotes}</p>
                        )}
                        {!v.resolvedAt && (
                          <div className="flex gap-2 mt-2">
                            <WarningEmailDialog violationId={v.id} studentName={studentName} />
                            <ResolveViolationButton
                              violationId={v.id}
                              onSuccess={() => refetchDetail()}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {detail && detail.violations.length === 0 && (
              <div className="text-center py-4 text-muted-foreground text-sm">
                <CheckCircle className="h-6 w-6 mx-auto mb-1 text-green-500" />
                No violations recorded — scholarship in good standing.
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ResolveViolationButton({ violationId, onSuccess }: { violationId: number; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");

  const resolveMutation = trpc.scholarships.resolveViolation.useMutation({
    onSuccess: () => {
      toast.success("Violation resolved");
      setOpen(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-green-600 border-green-300 hover:bg-green-50">
          <CheckCircle className="h-3.5 w-3.5" />
          Resolve
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Resolve Violation</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Resolution Notes *</Label>
            <Textarea
              placeholder="Describe how this violation was resolved..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() => resolveMutation.mutate({ violationId, resolvedNotes: notes })}
              disabled={!notes || resolveMutation.isPending}
            >
              {resolveMutation.isPending ? "Saving..." : "Mark Resolved"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Scholarships Page ───────────────────────────────────────────────────
export default function Scholarships() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const { data: allScholarships = [], refetch } = trpc.scholarships.list.useQuery();

  const filtered = (allScholarships as any[]).filter((s) => {
    const name = `${s.student?.firstName ?? ""} ${s.student?.lastName ?? ""}`.toLowerCase();
    const matchSearch = !search || name.includes(search.toLowerCase()) || s.scholarship.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || s.scholarship.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const counts = {
    all: (allScholarships as any[]).length,
    active: (allScholarships as any[]).filter((s) => s.scholarship.status === "active").length,
    warning: (allScholarships as any[]).filter((s) => s.scholarship.status === "warning").length,
    probation: (allScholarships as any[]).filter((s) => s.scholarship.status === "probation").length,
    revoked: (allScholarships as any[]).filter((s) => s.scholarship.status === "revoked").length,
  };

  // Total monthly cost to academy
  const totalAcademyCost = (allScholarships as any[])
    .filter((s) => s.scholarship.status === "active" || s.scholarship.status === "warning")
    .reduce((sum: number, s: any) => {
      const tier = TUITION_TIERS.find((t) => t.value === s.scholarship.tuitionTier);
      return sum + (tier ? 15000 * tier.discount / 100 : 0);
    }, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Award className="h-6 w-6 text-amber-600" />
            Scholarship Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {counts.all} scholarships · Academy monthly contribution: {formatMXN(totalAcademyCost)}
          </p>
        </div>
        <AddScholarshipDialog onSuccess={refetch} />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Active", count: counts.active, color: "text-green-600", bg: "bg-green-50 border-green-200" },
          { label: "Warning", count: counts.warning, color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-200" },
          { label: "Probation", count: counts.probation, color: "text-orange-600", bg: "bg-orange-50 border-orange-200" },
          { label: "Revoked", count: counts.revoked, color: "text-red-600", bg: "bg-red-50 border-red-200" },
        ].map((item) => (
          <Card key={item.label} className={`border ${item.bg} cursor-pointer`} onClick={() => setFilterStatus(item.label.toLowerCase())}>
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold ${item.color}`}>{item.count}</p>
              <p className="text-xs text-muted-foreground">{item.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by student or scholarship name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter status..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="probation">Probation</SelectItem>
            <SelectItem value="revoked">Revoked</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
        {filterStatus !== "all" && (
          <Button variant="ghost" size="sm" onClick={() => setFilterStatus("all")}>
            Clear filter
          </Button>
        )}
      </div>

      {/* Scholarship list */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Award className="h-10 w-10 mx-auto mb-3 opacity-30" />
            {(allScholarships as any[]).length === 0
              ? "No scholarships yet. Click \"Add Scholarship\" to grant the first one."
              : "No scholarships match your filters."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s: any) => (
            <ScholarshipCard key={s.scholarship.id} scholarship={s} onRefetch={refetch} />
          ))}
        </div>
      )}
    </div>
  );
}
