import { CheckCircle2, Clock, AlertTriangle, XCircle, MinusCircle, FileText, Send, SkipForward, Ban, Wifi } from "lucide-react";

const statusConfig: Record<string, {
  label: string;
  labelEs: string;
  className: string;
  dotColor: string;
  Icon: React.ElementType;
}> = {
  // Parent/Student statuses
  active:      { label: "Active",      labelEs: "Activo",        className: "bg-green-100 text-green-800 border-green-300",    dotColor: "bg-green-500",  Icon: CheckCircle2 },
  overdue:     { label: "Overdue",     labelEs: "Vencido",       className: "bg-red-100 text-red-800 border-red-300",          dotColor: "bg-red-500",    Icon: AlertTriangle },
  suspended:   { label: "Suspended",   labelEs: "Suspendido",    className: "bg-gray-100 text-gray-700 border-gray-300",       dotColor: "bg-gray-400",   Icon: Ban },
  online_only: { label: "Online Only", labelEs: "Solo en Línea", className: "bg-orange-100 text-orange-800 border-orange-300", dotColor: "bg-orange-500", Icon: Wifi },
  // Invoice statuses
  draft:       { label: "Draft",       labelEs: "Borrador",      className: "bg-slate-100 text-slate-700 border-slate-300",    dotColor: "bg-slate-400",  Icon: FileText },
  pending:     { label: "Pending",     labelEs: "Pendiente",     className: "bg-yellow-100 text-yellow-800 border-yellow-300", dotColor: "bg-yellow-500", Icon: Clock },
  partial:     { label: "Partial",     labelEs: "Parcial",       className: "bg-blue-100 text-blue-800 border-blue-300",       dotColor: "bg-blue-500",   Icon: MinusCircle },
  paid:        { label: "Paid",        labelEs: "Pagado",        className: "bg-green-100 text-green-800 border-green-300",    dotColor: "bg-green-500",  Icon: CheckCircle2 },
  escalated:   { label: "Escalated",   labelEs: "Escalado",      className: "bg-red-100 text-red-800 border-red-300",          dotColor: "bg-red-500",    Icon: AlertTriangle },
  cancelled:   { label: "Cancelled",   labelEs: "Cancelado",     className: "bg-gray-100 text-gray-700 border-gray-300",       dotColor: "bg-gray-400",   Icon: XCircle },
  // Reminder statuses
  sent:        { label: "Sent",        labelEs: "Enviado",       className: "bg-green-100 text-green-800 border-green-300",    dotColor: "bg-green-500",  Icon: Send },
  failed:      { label: "Failed",      labelEs: "Fallido",       className: "bg-red-100 text-red-800 border-red-300",          dotColor: "bg-red-500",    Icon: XCircle },
  skipped:     { label: "Skipped",     labelEs: "Omitido",       className: "bg-gray-100 text-gray-700 border-gray-300",       dotColor: "bg-gray-400",   Icon: SkipForward },
  inactive:    { label: "Inactive",    labelEs: "Inactivo",      className: "bg-gray-100 text-gray-700 border-gray-300",       dotColor: "bg-gray-400",   Icon: Ban },
};

interface StatusBadgeProps {
  status: string;
  lang?: "en" | "es";
  className?: string;
  /** "default" = small with dot (used in tables/lists), "invoice" = larger with icon (used in invoice rows) */
  variant?: "default" | "invoice";
}

export function StatusBadge({ status, lang = "en", className = "", variant = "default" }: StatusBadgeProps) {
  const config = statusConfig[status] ?? {
    label: status,
    labelEs: status,
    className: "bg-gray-100 text-gray-700 border-gray-300",
    dotColor: "bg-gray-400",
    Icon: FileText,
  };
  const label = lang === "es" ? config.labelEs : config.label;
  const { Icon } = config;

  if (variant === "invoice") {
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${config.className} ${className}`}>
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {label}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${config.className} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotColor}`} />
      {label}
    </span>
  );
}

/** Returns a colored left-border accent class for invoice rows based on status */
export function getInvoiceRowAccent(status: string): string {
  const map: Record<string, string> = {
    paid:      "border-l-4 border-l-green-500",
    pending:   "border-l-4 border-l-yellow-400",
    partial:   "border-l-4 border-l-blue-400",
    overdue:   "border-l-4 border-l-red-500",
    escalated: "border-l-4 border-l-red-700",
    draft:     "border-l-4 border-l-slate-300",
    cancelled: "border-l-4 border-l-gray-300",
  };
  return map[status] ?? "border-l-4 border-l-gray-200";
}
