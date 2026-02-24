import { Badge } from "@/components/ui/badge";

const statusConfig: Record<string, { label: string; labelEs: string; className: string }> = {
  // Parent/Student statuses
  active: { label: "Active", labelEs: "Activo", className: "bg-green-100 text-green-800 border-green-200" },
  overdue: { label: "Overdue", labelEs: "Vencido", className: "bg-red-100 text-red-800 border-red-200" },
  suspended: { label: "Suspended", labelEs: "Suspendido", className: "bg-gray-100 text-gray-700 border-gray-200" },
  online_only: { label: "Online Only", labelEs: "Solo en Línea", className: "bg-orange-100 text-orange-800 border-orange-200" },
  // Invoice statuses
  draft: { label: "Draft", labelEs: "Borrador", className: "bg-slate-100 text-slate-700 border-slate-200" },
  pending: { label: "Pending", labelEs: "Pendiente", className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  partial: { label: "Partial", labelEs: "Parcial", className: "bg-blue-100 text-blue-800 border-blue-200" },
  paid: { label: "Paid", labelEs: "Pagado", className: "bg-green-100 text-green-800 border-green-200" },
  escalated: { label: "Escalated", labelEs: "Escalado", className: "bg-red-100 text-red-800 border-red-200" },
  cancelled: { label: "Cancelled", labelEs: "Cancelado", className: "bg-gray-100 text-gray-700 border-gray-200" },
  // Reminder statuses
  sent: { label: "Sent", labelEs: "Enviado", className: "bg-green-100 text-green-800 border-green-200" },
  failed: { label: "Failed", labelEs: "Fallido", className: "bg-red-100 text-red-800 border-red-200" },
  skipped: { label: "Skipped", labelEs: "Omitido", className: "bg-gray-100 text-gray-700 border-gray-200" },
  inactive: { label: "Inactive", labelEs: "Inactivo", className: "bg-gray-100 text-gray-700 border-gray-200" },
};

interface StatusBadgeProps {
  status: string;
  lang?: "en" | "es";
  className?: string;
}

export function StatusBadge({ status, lang = "en", className = "" }: StatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, labelEs: status, className: "bg-gray-100 text-gray-700 border-gray-200" };
  const label = lang === "es" ? config.labelEs : config.label;
  return (
    <Badge variant="outline" className={`text-xs font-medium border ${config.className} ${className}`}>
      {label}
    </Badge>
  );
}
