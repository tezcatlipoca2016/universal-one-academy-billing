import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Plus,
  Mail,
  MessageSquare,
  Eye,
  Pencil,
  Trash2,
  Sparkles,
  Copy,
  Globe,
  Receipt,
  Save,
  Loader2,
} from "lucide-react";

const CATEGORIES = [
  { value: "reminder", label: "Payment Reminder" },
  { value: "receipt", label: "Receipt" },
  { value: "thank_you", label: "Thank You Letter" },
  { value: "bulk", label: "Bulk Notice" },
  { value: "general", label: "General" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "both", label: "Both" },
];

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

const CHANNEL_COLORS: Record<string, string> = {
  email: "bg-blue-100 text-blue-800",
  whatsapp: "bg-green-100 text-green-800",
};

const CATEGORY_COLORS: Record<string, string> = {
  reminder: "bg-orange-100 text-orange-800",
  receipt: "bg-purple-100 text-purple-800",
  thank_you: "bg-pink-100 text-pink-800",
  bulk: "bg-yellow-100 text-yellow-800",
  general: "bg-gray-100 text-gray-800",
};

function previewTemplate(body: string, subject?: string | null) {
  const sampleData: Record<string, string> = {
    parentName: "María García",
    studentName: "Carlos García",
    amount: "$2,500.00",
    dueDate: "March 1, 2025",
    invoiceNumber: "INV-2025-001",
    period: "February 2025",
    daysLate: "5",
    paymentLink: "https://pay.universalone.edu/invoice/INV-2025-001",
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

function TemplateForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: any;
  onSave: (data: any) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    channel: initial?.channel ?? "email",
    language: initial?.language ?? "en",
    category: initial?.category ?? "general",
    subject: initial?.subject ?? "",
    body: initial?.body ?? "",
  });
  const [showPreview, setShowPreview] = useState(false);
  const { preview, subjectPreview } = previewTemplate(form.body, form.subject);

  const insertVariable = (v: string) => {
    setForm((f) => ({ ...f, body: f.body + v }));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 space-y-1.5">
          <Label>Template Name *</Label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Monthly Tuition Reminder (EN)"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Channel *</Label>
          <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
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
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Language *</Label>
          <Select value={form.language} onValueChange={(v) => setForm({ ...form, language: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label>Category *</Label>
          <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {form.channel === "email" && (
          <div className="col-span-2 space-y-1.5">
            <Label>Subject Line</Label>
            <Input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g. Tuition Payment Due – {{invoiceNumber}}"
            />
          </div>
        )}
      </div>

      {/* Variable Chips */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">
          Click a variable to insert it into the message body:
        </Label>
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
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? "Edit" : "Preview"}
          </Button>
        </div>
        {showPreview ? (
          <div className="border rounded-lg p-4 bg-muted/30 text-sm whitespace-pre-wrap font-mono min-h-32">
            {form.channel === "email" && subjectPreview && (
              <div className="mb-3 pb-2 border-b">
                <span className="text-xs text-muted-foreground font-sans">Subject: </span>
                <span className="font-semibold font-sans">{subjectPreview}</span>
              </div>
            )}
            {preview}
          </div>
        ) : (
          <Textarea
            rows={8}
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Write your message here. Use {{variableName}} for dynamic content."
            className="font-mono text-sm"
          />
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          onClick={() => onSave(form)}
          disabled={!form.name || !form.body}
        >
          Save Template
        </Button>
      </div>
    </div>
  );
}

function TemplateCard({
  template,
  onEdit,
  onDelete,
}: {
  template: any;
  onEdit: (t: any) => void;
  onDelete: (id: number) => void;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const { preview, subjectPreview } = previewTemplate(template.body, template.subject);

  return (
    <Card className="group">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{template.name}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span
                className={`px-1.5 py-0.5 rounded text-xs font-medium ${CHANNEL_COLORS[template.channel] ?? ""}`}
              >
                {template.channel === "email" ? (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" /> Email
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" /> WhatsApp
                  </span>
                )}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-xs font-medium ${CATEGORY_COLORS[template.category] ?? ""}`}
              >
                {CATEGORIES.find((c) => c.value === template.category)?.label ?? template.category}
              </span>
              <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 flex items-center gap-1">
                <Globe className="h-3 w-3" />
                {template.language.toUpperCase()}
              </span>
              {template.isDefault && (
                <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
                  Default
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setShowPreview(!showPreview)}
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => onEdit(template)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-destructive hover:text-destructive"
              onClick={() => onDelete(template.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {template.subject && (
          <p className="text-xs text-muted-foreground">
            <span className="font-medium">Subject:</span> {template.subject}
          </p>
        )}

        {showPreview ? (
          <div className="border rounded p-3 bg-muted/30 text-xs whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
            {template.channel === "email" && subjectPreview && (
              <div className="mb-2 pb-1.5 border-b font-sans">
                <span className="text-muted-foreground">Subject: </span>
                <span className="font-semibold">{subjectPreview}</span>
              </div>
            )}
            {preview}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground line-clamp-2 font-mono">{template.body}</p>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Receipt Template Editor ────────────────────────────────────────────────
function ReceiptTemplateEditor() {
  const { data: existing, isLoading } = trpc.payments.getReceiptTemplate.useQuery();
  const utils = trpc.useUtils();

  const DEFAULT_SUBJECT = "✅ Payment Receipt — Invoice {{invoiceNumber}}";
  const DEFAULT_HEADER = "Dear {{parentName}},";
  const DEFAULT_FOOTER =
    "Thank you for your payment. If you have any questions, please contact the administration office.";

  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [headerText, setHeaderText] = useState(DEFAULT_HEADER);
  const [footerText, setFooterText] = useState(DEFAULT_FOOTER);
  const [loaded, setLoaded] = useState(false);

  // Populate from saved template once loaded
  if (!loaded && !isLoading && existing !== undefined) {
    if (existing) {
      try {
        const parsed = JSON.parse(existing.body);
        setHeaderText(parsed.headerText ?? DEFAULT_HEADER);
        setFooterText(parsed.footerText ?? DEFAULT_FOOTER);
      } catch {
        setFooterText(existing.body ?? DEFAULT_FOOTER);
      }
      setSubject(existing.subject ?? DEFAULT_SUBJECT);
    }
    setLoaded(true);
  }

  const saveMutation = trpc.payments.upsertReceiptTemplate.useMutation({
    onSuccess: () => {
      toast.success("Receipt template saved!");
      utils.payments.getReceiptTemplate.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const RECEIPT_VARS = [
    "{{parentName}}",
    "{{invoiceNumber}}",
    "{{amount}}",
    "{{paymentDate}}",
    "{{studentName}}",
    "{{balance}}",
    "{{schoolName}}",
  ];

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-4 w-4 text-purple-600" />
            Default Receipt Email Template
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            This template is used every time a receipt email is sent. You can still add a custom
            per-send message in the Send Receipt dialog.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Variable chips */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Available variables (click to copy):</Label>
            <div className="flex flex-wrap gap-1.5">
              {RECEIPT_VARS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(v);
                    toast.success(`Copied ${v}`);
                  }}
                  className="px-2 py-0.5 rounded text-xs font-mono bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors border border-purple-200"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div className="space-y-1.5">
            <Label>Email Subject *</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={DEFAULT_SUBJECT}
            />
          </div>

          {/* Header greeting */}
          <div className="space-y-1.5">
            <Label>Opening Greeting</Label>
            <Input
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              placeholder={DEFAULT_HEADER}
            />
            <p className="text-xs text-muted-foreground">
              This appears at the top of the email body, e.g. &ldquo;Dear &#123;&#123;parentName&#125;&#125;,&rdquo;
            </p>
          </div>

          {/* Footer */}
          <div className="space-y-1.5">
            <Label>Closing Message</Label>
            <Textarea
              rows={3}
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              placeholder={DEFAULT_FOOTER}
              className="resize-none text-sm"
            />
            <p className="text-xs text-muted-foreground">
              This appears at the bottom of the receipt email after the payment summary table.
            </p>
          </div>

          {/* Preview box */}
          <div className="rounded-lg border bg-muted/20 p-4 space-y-2 text-sm">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Preview</p>
            <p className="font-medium">
              Subject: {subject.replace("{{invoiceNumber}}", "INV-2025-001")}
            </p>
            <p className="text-muted-foreground">
              {headerText.replace("{{parentName}}", "María García")}
            </p>
            <p className="text-muted-foreground text-xs italic">
              [Payment summary table with amount, method, date, balance…]
            </p>
            <p className="text-muted-foreground">{footerText}</p>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={() => saveMutation.mutate({ subject, headerText, footerText })}
              disabled={saveMutation.isPending || !subject.trim()}
              className="gap-2"
            >
              {saveMutation.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>
              ) : (
                <><Save className="h-4 w-4" /> Save Template</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Templates() {
  const [activeTab, setActiveTab] = useState("email");
  const [editTemplate, setEditTemplate] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);

  const { data: templates = [], refetch } = trpc.templates.list.useQuery();

  const createMutation = trpc.templates.create.useMutation({
    onSuccess: () => {
      toast.success("Template created");
      setShowCreate(false);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.templates.update.useMutation({
    onSuccess: () => {
      toast.success("Template updated");
      setEditTemplate(null);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.templates.delete.useMutation({
    onSuccess: () => {
      toast.success("Template deleted");
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const seedMutation = trpc.templates.seedDefaults.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const emailTemplates = templates.filter((t: any) => t.channel === "email");
  const whatsappTemplates = templates.filter((t: any) => t.channel === "whatsapp");

  const handleSave = (data: any) => {
    if (editTemplate) {
      updateMutation.mutate({ id: editTemplate.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this template? This cannot be undone.")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Message Templates</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {templates.length} templates · {emailTemplates.length} email · {whatsappTemplates.length} WhatsApp
          </p>
        </div>
        <div className="flex items-center gap-2">
          {templates.length === 0 && (
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => seedMutation.mutate()}
              disabled={seedMutation.isPending}
            >
              <Sparkles className="h-4 w-4" />
              {seedMutation.isPending ? "Loading..." : "Load Default Templates"}
            </Button>
          )}
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> New Template
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Message Template</DialogTitle>
              </DialogHeader>
              <TemplateForm
                onSave={handleSave}
                onCancel={() => setShowCreate(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Variable Reference Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-primary mb-2">Available Template Variables</p>
          <div className="flex flex-wrap gap-1.5">
            {AVAILABLE_VARIABLES.map((v) => (
              <code
                key={v}
                className="px-1.5 py-0.5 rounded text-xs bg-white border border-primary/20 text-primary font-mono"
              >
                {v}
              </code>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            These placeholders are automatically replaced with real data when sending reminders or bulk messages.
          </p>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="email" className="gap-2">
            <Mail className="h-4 w-4" /> Email ({emailTemplates.length})
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="gap-2">
            <MessageSquare className="h-4 w-4" /> WhatsApp ({whatsappTemplates.length})
          </TabsTrigger>
          <TabsTrigger value="receipt" className="gap-2">
            <Receipt className="h-4 w-4" /> Receipt Template
          </TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="mt-4">
          {emailTemplates.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Mail className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No email templates yet.</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Click "Load Default Templates" to get started with pre-built EN/ES templates.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {emailTemplates.map((t: any) => (
                <TemplateCard
                  key={t.id}
                  template={t}
                  onEdit={setEditTemplate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="whatsapp" className="mt-4">
          {whatsappTemplates.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No WhatsApp templates yet.</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Click "Load Default Templates" to get started, or create a custom template.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {whatsappTemplates.map((t: any) => (
                <TemplateCard
                  key={t.id}
                  template={t}
                  onEdit={setEditTemplate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="receipt" className="mt-4">
          <ReceiptTemplateEditor />
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={!!editTemplate} onOpenChange={(o) => !o && setEditTemplate(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Template</DialogTitle>
          </DialogHeader>
          {editTemplate && (
            <TemplateForm
              initial={editTemplate}
              onSave={handleSave}
              onCancel={() => setEditTemplate(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
