import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  CalendarDays,
  UserCheck,
  UserX,
  Clock,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Users,
} from "lucide-react";

const STATUS_CONFIG = {
  present:  { label: "Present",  color: "bg-green-100 text-green-800 border-green-300",  icon: "✓", cellBg: "bg-green-50" },
  absent:   { label: "Absent",   color: "bg-red-100 text-red-800 border-red-300",        icon: "✗", cellBg: "bg-red-50" },
  tardy:    { label: "Tardy",    color: "bg-amber-100 text-amber-800 border-amber-300",  icon: "T", cellBg: "bg-amber-50" },
  excused:  { label: "Excused",  color: "bg-blue-100 text-blue-800 border-blue-300",     icon: "E", cellBg: "bg-blue-50" },
  holiday:  { label: "Holiday",  color: "bg-purple-100 text-purple-800 border-purple-300", icon: "H", cellBg: "bg-purple-50" },
};

function getMonthDays(year: number, month: number) {
  const days = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const dayOfWeek = date.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Skip weekends
      days.push(d);
    }
  }
  return days;
}

function formatDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function MonthlyCalendarView({ month, students, attendanceData }: {
  month: string;
  students: any[];
  attendanceData: any[];
}) {
  const [year, mon] = month.split("-").map(Number);
  const days = getMonthDays(year, mon - 1);
  const utils = trpc.useUtils();

  const bulkMark = trpc.attendance.bulkMark.useMutation({
    onSuccess: (res) => {
      toast.success(`Saved ${res.total} attendance records`);
      utils.attendance.getByMonth.invalidate();
      utils.attendance.getMonthlySummary.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const singleMark = trpc.attendance.markAttendance.useMutation({
    onSuccess: () => utils.attendance.getByMonth.invalidate(),
    onError: (err) => toast.error(err.message),
  });

  // Build a lookup: studentId -> date -> record
  const lookup = useMemo(() => {
    const map: Record<number, Record<string, any>> = {};
    for (const rec of attendanceData) {
      if (!map[rec.studentId]) map[rec.studentId] = {};
      map[rec.studentId][rec.date] = rec;
    }
    return map;
  }, [attendanceData]);

  const handleCellClick = (student: any, day: number) => {
    const date = formatDate(year, mon - 1, day);
    const current = lookup[student.id]?.[date]?.status;
    const statuses = ["present", "absent", "tardy", "excused"] as const;
    const nextIdx = current ? (statuses.indexOf(current as any) + 1) % statuses.length : 0;
    const nextStatus = statuses[nextIdx];

    singleMark.mutate({
      studentId: student.id,
      parentId: student.parentId,
      date,
      status: nextStatus,
    });
  };

  const handleMarkAllPresent = (day: number) => {
    const date = formatDate(year, mon - 1, day);
    const records = students.map((s) => ({
      studentId: s.id,
      parentId: s.parentId,
      status: "present" as const,
    }));
    bulkMark.mutate({ date, records });
  };

  if (students.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p>No students found. Add students first to track attendance.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse min-w-[600px]">
        <thead>
          <tr>
            <th className="sticky left-0 bg-background border border-border px-3 py-2 text-left font-semibold min-w-[140px] z-10">
              Student
            </th>
            {days.map((day) => (
              <th key={day} className="border border-border px-1 py-2 text-center min-w-[36px]">
                <div className="font-semibold">{day}</div>
                <button
                  onClick={() => handleMarkAllPresent(day)}
                  className="text-[10px] text-primary hover:underline mt-0.5 block w-full"
                  title="Mark all present"
                >
                  All ✓
                </button>
              </th>
            ))}
            <th className="border border-border px-2 py-2 text-center font-semibold min-w-[60px]">P</th>
            <th className="border border-border px-2 py-2 text-center font-semibold min-w-[60px]">A</th>
            <th className="border border-border px-2 py-2 text-center font-semibold min-w-[60px]">T</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const studentRecs = lookup[student.id] ?? {};
            const present = Object.values(studentRecs).filter((r: any) => r.status === "present").length;
            const absent = Object.values(studentRecs).filter((r: any) => r.status === "absent").length;
            const tardy = Object.values(studentRecs).filter((r: any) => r.status === "tardy").length;
            return (
              <tr key={student.id} className="hover:bg-muted/20">
                <td className="sticky left-0 bg-background border border-border px-3 py-1.5 z-10">
                  <div className="font-medium">{student.firstName} {student.lastName}</div>
                  <div className="text-muted-foreground text-[10px]">{student.grade ?? "—"}</div>
                </td>
                {days.map((day) => {
                  const date = formatDate(year, mon - 1, day);
                  const rec = studentRecs[date];
                  const cfg = rec ? STATUS_CONFIG[rec.status as keyof typeof STATUS_CONFIG] : null;
                  return (
                    <td
                      key={day}
                      onClick={() => handleCellClick(student, day)}
                      className={`border border-border text-center cursor-pointer hover:opacity-80 transition-opacity ${cfg?.cellBg ?? "hover:bg-muted/30"}`}
                      title={`${student.firstName} — ${date}: ${cfg?.label ?? "Click to mark"}`}
                    >
                      <span className={`text-xs font-bold ${cfg ? "" : "text-muted-foreground/30"}`}>
                        {cfg?.icon ?? "·"}
                      </span>
                    </td>
                  );
                })}
                <td className="border border-border text-center font-semibold text-green-700">{present}</td>
                <td className="border border-border text-center font-semibold text-red-600">{absent}</td>
                <td className="border border-border text-center font-semibold text-amber-600">{tardy}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
          <span key={key} className={`px-2 py-0.5 rounded border ${cfg.color}`}>
            {cfg.icon} {cfg.label}
          </span>
        ))}
        <span className="text-muted-foreground italic">Click any cell to cycle through statuses</span>
      </div>
    </div>
  );
}

function AbsenceAlerts({ month }: { month: string }) {
  const utils = trpc.useUtils();
  const { data: alerts = [] } = trpc.attendance.getAbsenceAlerts.useQuery({ month, threshold: 3 });
  const markNotif = trpc.attendance.markNotificationSent.useMutation({
    onSuccess: () => {
      toast.success("Notification marked as sent");
      utils.attendance.getAbsenceAlerts.invalidate();
    },
  });

  const [notifDialog, setNotifDialog] = useState<any>(null);
  const [notifNote, setNotifNote] = useState("");
  const [notifChannel, setNotifChannel] = useState<"email" | "whatsapp" | "both">("email");

  const generateMessage = (alert: any, lang: "en" | "es") => {
    if (lang === "es") {
      return `Estimado/a ${alert.parentFirstName} ${alert.parentLastName},\n\nLe informamos que su hijo/a ${alert.studentFirstName} ${alert.studentLastName} ha acumulado ${alert.absenceCount} ausencias este mes.\n\nLe pedimos que tome las medidas necesarias para mejorar la asistencia. Si necesita asistencia, por favor contáctenos.\n\nAtentamente,\nUniversal One International Academy\nContact@universaloneacademy.com`;
    }
    return `Dear ${alert.parentFirstName} ${alert.parentLastName},\n\nWe are writing to inform you that your child ${alert.studentFirstName} ${alert.studentLastName} has accumulated ${alert.absenceCount} absences this month.\n\nWe kindly ask that you take the necessary steps to improve attendance. If you need assistance, please contact us.\n\nSincerely,\nUniversal One International Academy\nContact@universaloneacademy.com`;
  };

  if (alerts.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-green-500 opacity-60" />
        <p>No students with 3+ absences this month.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        {alerts.length} student{alerts.length !== 1 ? "s" : ""} with 3 or more absences this month
      </p>
      {(alerts as any[]).map((alert: any) => (
        <Card key={alert.studentId} className="border-amber-200">
          <CardContent className="pt-4">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <p className="font-semibold">{alert.studentFirstName} {alert.studentLastName}</p>
                <p className="text-sm text-muted-foreground">{alert.grade ?? "—"} · Parent: {alert.parentFirstName} {alert.parentLastName}</p>
                <p className="text-xs text-muted-foreground">{alert.parentEmail}</p>
                <div className="flex gap-2 mt-2">
                  <Badge variant="outline" className="border-red-300 text-red-700 bg-red-50">
                    <UserX className="h-3 w-3 mr-1" />
                    {alert.absenceCount} absences
                  </Badge>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => { setNotifDialog(alert); setNotifNote(generateMessage(alert, "en")); }}
              >
                <Bell className="h-3.5 w-3.5" />
                Send Notice
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Notification compose dialog */}
      <Dialog open={!!notifDialog} onOpenChange={(v) => !v && setNotifDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Absence Notice</DialogTitle>
          </DialogHeader>
          {notifDialog && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setNotifNote(generateMessage(notifDialog, "en"))}>English</Button>
                <Button size="sm" variant="outline" onClick={() => setNotifNote(generateMessage(notifDialog, "es"))}>Español</Button>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Channel</label>
                <Select value={notifChannel} onValueChange={(v) => setNotifChannel(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Message</label>
                <Textarea
                  value={notifNote}
                  onChange={(e) => setNotifNote(e.target.value)}
                  rows={8}
                  className="text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setNotifDialog(null)}>Cancel</Button>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(notifNote);
                    toast.success("Message copied to clipboard — paste into your email or WhatsApp");
                    setNotifDialog(null);
                  }}
                >
                  Copy Message
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryTable({ month }: { month: string }) {
  const { data: summary = [] } = trpc.attendance.getMonthlySummary.useQuery({ month });

  if ((summary as any[]).length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p>No attendance data recorded for this month yet.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th className="text-left py-2 px-3 font-semibold">Student</th>
            <th className="text-left py-2 px-3 font-semibold">Grade</th>
            <th className="text-center py-2 px-3 font-semibold text-green-700">Present</th>
            <th className="text-center py-2 px-3 font-semibold text-red-600">Absent</th>
            <th className="text-center py-2 px-3 font-semibold text-amber-600">Tardy</th>
            <th className="text-center py-2 px-3 font-semibold text-blue-600">Excused</th>
            <th className="text-center py-2 px-3 font-semibold">Rate</th>
          </tr>
        </thead>
        <tbody>
          {(summary as any[]).map((row: any) => {
            const total = row.present + row.absent + row.tardy + row.excused;
            const rate = total > 0 ? Math.round((row.present / total) * 100) : 0;
            return (
              <tr key={row.studentId} className="border-b hover:bg-muted/30">
                <td className="py-2 px-3 font-medium">{row.studentName}</td>
                <td className="py-2 px-3 text-muted-foreground">{row.grade ?? "—"}</td>
                <td className="py-2 px-3 text-center font-semibold text-green-700">{row.present}</td>
                <td className="py-2 px-3 text-center font-semibold text-red-600">{row.absent}</td>
                <td className="py-2 px-3 text-center font-semibold text-amber-600">{row.tardy}</td>
                <td className="py-2 px-3 text-center font-semibold text-blue-600">{row.excused}</td>
                <td className="py-2 px-3 text-center">
                  <span className={`font-semibold ${rate >= 90 ? "text-green-600" : rate >= 75 ? "text-amber-600" : "text-red-600"}`}>
                    {rate}%
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AttendancePage() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);
  const { language } = useLanguage();

  const monthStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;

  const { data: studentsData } = trpc.students.list.useQuery();
  const { data: attendanceData = [] } = trpc.attendance.getByMonth.useQuery({ month: monthStr });

  const students = (studentsData ?? []) as any[];

  const monthName = new Date(currentYear, currentMonth - 1, 1).toLocaleString(
    language === "es" ? "es-MX" : "en-US",
    { month: "long", year: "numeric" }
  );

  const prevMonth = () => {
    if (currentMonth === 1) { setCurrentYear(y => y - 1); setCurrentMonth(12); }
    else setCurrentMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (currentMonth === 12) { setCurrentYear(y => y + 1); setCurrentMonth(1); }
    else setCurrentMonth(m => m + 1);
  };

  // Quick stats
  const totalRecords = (attendanceData as any[]).length;
  const presentCount = (attendanceData as any[]).filter((r: any) => r.status === "present").length;
  const absentCount = (attendanceData as any[]).filter((r: any) => r.status === "absent").length;
  const tardyCount = (attendanceData as any[]).filter((r: any) => r.status === "tardy").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-primary" />
            Attendance
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {students.length} students · {monthName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold min-w-[140px] text-center">{monthName}</span>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Present", value: presentCount, icon: UserCheck, color: "text-green-600" },
          { label: "Absent", value: absentCount, icon: UserX, color: "text-red-600" },
          { label: "Tardy", value: tardyCount, icon: Clock, color: "text-amber-600" },
          { label: "Total Records", value: totalRecords, icon: CalendarDays, color: "text-primary" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className={`text-2xl font-bold ${color}`}>{value}</p>
                </div>
                <Icon className={`h-8 w-8 opacity-20 ${color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="calendar">
        <TabsList>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          <TabsTrigger value="summary">Monthly Summary</TabsTrigger>
          <TabsTrigger value="alerts" className="gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Absence Alerts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="mt-4">
          <Card>
            <CardContent className="pt-4">
              <MonthlyCalendarView
                month={monthStr}
                students={students}
                attendanceData={attendanceData as any[]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Monthly Attendance Summary — {monthName}</CardTitle>
            </CardHeader>
            <CardContent>
              <SummaryTable month={monthStr} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Students with 3+ Absences — {monthName}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AbsenceAlerts month={monthStr} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
