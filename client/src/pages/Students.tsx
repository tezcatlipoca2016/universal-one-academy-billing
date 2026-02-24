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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Plus, Search, GraduationCap, ChevronRight } from "lucide-react";

function AddStudentDialog({ parents, onSuccess }: { parents: any[]; onSuccess: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ parentId: "", firstName: "", lastName: "", grade: "", notes: "" });

  const createMutation = trpc.students.create.useMutation({
    onSuccess: () => {
      toast.success("Student added successfully");
      setOpen(false);
      setForm({ parentId: "", firstName: "", lastName: "", grade: "", notes: "" });
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="h-4 w-4" />{t("students.addStudent")}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{t("students.addStudent")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Parent *</Label>
            <Select value={form.parentId} onValueChange={(v) => setForm({ ...form, parentId: v })}>
              <SelectTrigger><SelectValue placeholder="Select parent..." /></SelectTrigger>
              <SelectContent>
                {parents.map((p: any) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.firstName} {p.lastName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("students.title")} First Name *</Label>
              <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Last Name *</Label>
              <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("students.grade")}</Label>
            <Input placeholder="e.g. 3rd, K, 10th" value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button
              onClick={() => createMutation.mutate({ parentId: parseInt(form.parentId), firstName: form.firstName, lastName: form.lastName, grade: form.grade || null })}
              disabled={!form.parentId || !form.firstName || !form.lastName || createMutation.isPending}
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

  const { data: students = [], refetch } = trpc.students.list.useQuery();
  const { data: parents = [] } = trpc.parents.list.useQuery();

  const parentMap = Object.fromEntries(parents.map((p: any) => [p.id, p]));

  const filtered = students.filter((s: any) => {
    return !search || `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("students.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{students.length} enrolled</p>
        </div>
        <AddStudentDialog parents={parents} onSuccess={refetch} />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search students..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No students found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((student: any) => {
            const parent = parentMap[student.parentId];
            return (
              <div
                key={student.id}
                className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => setLocation(`/parents/${student.parentId}`)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                    {student.firstName[0]}{student.lastName[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{student.firstName} {student.lastName}</p>
                    <p className="text-xs text-muted-foreground">
                      {student.grade ? `Grade ${student.grade}` : "No grade"} · Parent: {parent ? `${parent.firstName} ${parent.lastName}` : "Unknown"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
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
