import React, { createContext, useContext, useState, useCallback } from "react";

type Language = "en" | "es";

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation
    "nav.dashboard": "Dashboard",
    "nav.parents": "Parents",
    "nav.students": "Students",
    "nav.invoices": "Invoices",
    "nav.payments": "Payments",
    "nav.fees": "Fee Categories",
    "nav.reminders": "Reminders",
    "nav.reports": "Reports",
    "nav.settings": "Settings",

    // Dashboard
    "dashboard.title": "Dashboard",
    "dashboard.totalParents": "Total Parents",
    "dashboard.totalStudents": "Total Students",
    "dashboard.overdueAccounts": "Overdue Accounts",
    "dashboard.totalOutstanding": "Total Outstanding",
    "dashboard.totalCollected": "Total Collected",
    "dashboard.recentActivity": "Recent Activity",
    "dashboard.overdueParents": "Overdue Parents",
    "dashboard.quarterlyProjections": "Quarterly Projections",
    "dashboard.paymentTrend": "Payment Trend (6 Months)",
    "dashboard.expected": "Expected",
    "dashboard.collected": "Collected",
    "dashboard.outstanding": "Outstanding",

    // Parents
    "parents.title": "Parents",
    "parents.addParent": "Add Parent",
    "parents.searchParents": "Search parents...",
    "parents.firstName": "First Name",
    "parents.lastName": "Last Name",
    "parents.email": "Email",
    "parents.phone": "Phone",
    "parents.whatsapp": "WhatsApp Number",
    "parents.preferredLanguage": "Preferred Language",
    "parents.preferredContact": "Preferred Contact",
    "parents.paymentMethods": "Payment Methods",
    "parents.paypalEmail": "PayPal Email",
    "parents.cashAppTag": "Cash App $Tag",
    "parents.dollaTag": "Dolla App Tag",
    "parents.bankName": "Bank Name",
    "parents.bankAccount": "Account (last 4)",
    "parents.bankRouting": "Routing Number",
    "parents.address": "Address",
    "parents.notes": "Notes",
    "parents.accountStatus": "Account Status",
    "parents.active": "Active",
    "parents.overdue": "Overdue",
    "parents.suspended": "Suspended",
    "parents.onlineOnly": "Online Only",
    "parents.addNote": "Add Note",
    "parents.paymentHistory": "Payment History",
    "parents.statusHistory": "Status History",
    "parents.students": "Students",
    "parents.invoices": "Invoices",

    // Students
    "students.title": "Students",
    "students.addStudent": "Add Student",
    "students.grade": "Grade",
    "students.enrollmentDate": "Enrollment Date",
    "students.status": "Status",
    "students.active": "Active",
    "students.inactive": "Inactive",
    "students.onlineOnly": "Online Only",
    "students.suspended": "Suspended",

    // Invoices
    "invoices.title": "Invoices",
    "invoices.createInvoice": "Create Invoice",
    "invoices.invoiceNumber": "Invoice #",
    "invoices.parent": "Parent",
    "invoices.student": "Student",
    "invoices.totalAmount": "Total Amount",
    "invoices.paidAmount": "Paid Amount",
    "invoices.balance": "Balance",
    "invoices.dueDate": "Due Date",
    "invoices.issuedDate": "Issued Date",
    "invoices.status": "Status",
    "invoices.period": "Period",
    "invoices.lineItems": "Line Items",
    "invoices.addLineItem": "Add Line Item",
    "invoices.description": "Description",
    "invoices.quantity": "Qty",
    "invoices.unitPrice": "Unit Price",
    "invoices.total": "Total",
    "invoices.draft": "Draft",
    "invoices.pending": "Pending",
    "invoices.partial": "Partial",
    "invoices.paid": "Paid",
    "invoices.overdue": "Overdue",
    "invoices.escalated": "Escalated",
    "invoices.cancelled": "Cancelled",
    "invoices.recordPayment": "Record Payment",
    "invoices.viewReceipt": "View Receipt",
    "invoices.downloadReceipt": "Download Receipt",

    // Payments
    "payments.title": "Payments",
    "payments.recordPayment": "Record Payment",
    "payments.amount": "Amount",
    "payments.method": "Payment Method",
    "payments.reference": "Transaction Reference",
    "payments.date": "Payment Date",
    "payments.stripe": "Online Payment (Stripe)",
    "payments.paypal": "PayPal",
    "payments.cashApp": "Cash App",
    "payments.dolla": "Dolla App",
    "payments.bankTransfer": "Bank Transfer",
    "payments.cash": "Cash",
    "payments.other": "Other",
    "payments.receipt": "Receipt",
    "payments.thankYou": "Thank You Letter",
    "payments.payNow": "Pay Now Online",

    // Fee Categories
    "fees.title": "Fee Categories",
    "fees.addCategory": "Add Category",
    "fees.name": "Name",
    "fees.nameEs": "Name (Spanish)",
    "fees.type": "Type",
    "fees.defaultAmount": "Default Amount",
    "fees.tuition": "Tuition",
    "fees.books": "Books",
    "fees.digitalInscription": "Digital Inscription",
    "fees.physicalInscription": "Physical Inscription",
    "fees.damagedProperty": "Damaged Property",
    "fees.misc": "Miscellaneous",

    // Reminders
    "reminders.title": "Reminders",
    "reminders.pending": "Pending",
    "reminders.sent": "Sent",
    "reminders.failed": "Failed",
    "reminders.skipped": "Skipped",
    "reminders.scheduledAt": "Scheduled At",
    "reminders.sentAt": "Sent At",
    "reminders.channel": "Channel",
    "reminders.type": "Type",
    "reminders.processNow": "Process Pending Reminders",

    // Common
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.edit": "Edit",
    "common.delete": "Delete",
    "common.view": "View",
    "common.search": "Search",
    "common.filter": "Filter",
    "common.all": "All",
    "common.loading": "Loading...",
    "common.noData": "No data found",
    "common.actions": "Actions",
    "common.date": "Date",
    "common.amount": "Amount",
    "common.status": "Status",
    "common.name": "Name",
    "common.notes": "Notes",
    "common.close": "Close",
    "common.confirm": "Confirm",
    "common.back": "Back",
    "common.yes": "Yes",
    "common.no": "No",
    "common.english": "English",
    "common.spanish": "Spanish",
    "common.language": "Language",
  },
  es: {
    // Navigation
    "nav.dashboard": "Panel Principal",
    "nav.parents": "Padres",
    "nav.students": "Estudiantes",
    "nav.invoices": "Facturas",
    "nav.payments": "Pagos",
    "nav.fees": "Categorías de Tarifas",
    "nav.reminders": "Recordatorios",
    "nav.reports": "Reportes",
    "nav.settings": "Configuración",

    // Dashboard
    "dashboard.title": "Panel Principal",
    "dashboard.totalParents": "Total de Padres",
    "dashboard.totalStudents": "Total de Estudiantes",
    "dashboard.overdueAccounts": "Cuentas Vencidas",
    "dashboard.totalOutstanding": "Total Pendiente",
    "dashboard.totalCollected": "Total Recaudado",
    "dashboard.recentActivity": "Actividad Reciente",
    "dashboard.overdueParents": "Padres con Deuda",
    "dashboard.quarterlyProjections": "Proyecciones Trimestrales",
    "dashboard.paymentTrend": "Tendencia de Pagos (6 Meses)",
    "dashboard.expected": "Esperado",
    "dashboard.collected": "Recaudado",
    "dashboard.outstanding": "Pendiente",

    // Parents
    "parents.title": "Padres",
    "parents.addParent": "Agregar Padre",
    "parents.searchParents": "Buscar padres...",
    "parents.firstName": "Nombre",
    "parents.lastName": "Apellido",
    "parents.email": "Correo Electrónico",
    "parents.phone": "Teléfono",
    "parents.whatsapp": "Número de WhatsApp",
    "parents.preferredLanguage": "Idioma Preferido",
    "parents.preferredContact": "Contacto Preferido",
    "parents.paymentMethods": "Métodos de Pago",
    "parents.paypalEmail": "Correo de PayPal",
    "parents.cashAppTag": "Cash App $Tag",
    "parents.dollaTag": "Dolla App Tag",
    "parents.bankName": "Nombre del Banco",
    "parents.bankAccount": "Cuenta (últimos 4)",
    "parents.bankRouting": "Número de Ruta",
    "parents.address": "Dirección",
    "parents.notes": "Notas",
    "parents.accountStatus": "Estado de Cuenta",
    "parents.active": "Activo",
    "parents.overdue": "Vencido",
    "parents.suspended": "Suspendido",
    "parents.onlineOnly": "Solo en Línea",
    "parents.addNote": "Agregar Nota",
    "parents.paymentHistory": "Historial de Pagos",
    "parents.statusHistory": "Historial de Estado",
    "parents.students": "Estudiantes",
    "parents.invoices": "Facturas",

    // Students
    "students.title": "Estudiantes",
    "students.addStudent": "Agregar Estudiante",
    "students.grade": "Grado",
    "students.enrollmentDate": "Fecha de Inscripción",
    "students.status": "Estado",
    "students.active": "Activo",
    "students.inactive": "Inactivo",
    "students.onlineOnly": "Solo en Línea",
    "students.suspended": "Suspendido",

    // Invoices
    "invoices.title": "Facturas",
    "invoices.createInvoice": "Crear Factura",
    "invoices.invoiceNumber": "Factura #",
    "invoices.parent": "Padre",
    "invoices.student": "Estudiante",
    "invoices.totalAmount": "Monto Total",
    "invoices.paidAmount": "Monto Pagado",
    "invoices.balance": "Saldo",
    "invoices.dueDate": "Fecha de Vencimiento",
    "invoices.issuedDate": "Fecha de Emisión",
    "invoices.status": "Estado",
    "invoices.period": "Período",
    "invoices.lineItems": "Conceptos",
    "invoices.addLineItem": "Agregar Concepto",
    "invoices.description": "Descripción",
    "invoices.quantity": "Cant.",
    "invoices.unitPrice": "Precio Unitario",
    "invoices.total": "Total",
    "invoices.draft": "Borrador",
    "invoices.pending": "Pendiente",
    "invoices.partial": "Parcial",
    "invoices.paid": "Pagado",
    "invoices.overdue": "Vencido",
    "invoices.escalated": "Escalado",
    "invoices.cancelled": "Cancelado",
    "invoices.recordPayment": "Registrar Pago",
    "invoices.viewReceipt": "Ver Recibo",
    "invoices.downloadReceipt": "Descargar Recibo",

    // Payments
    "payments.title": "Pagos",
    "payments.recordPayment": "Registrar Pago",
    "payments.amount": "Monto",
    "payments.method": "Método de Pago",
    "payments.reference": "Referencia de Transacción",
    "payments.date": "Fecha de Pago",
    "payments.stripe": "Pago en Línea (Stripe)",
    "payments.paypal": "PayPal",
    "payments.cashApp": "Cash App",
    "payments.dolla": "Dolla App",
    "payments.bankTransfer": "Transferencia Bancaria",
    "payments.cash": "Efectivo",
    "payments.other": "Otro",
    "payments.receipt": "Recibo",
    "payments.thankYou": "Carta de Agradecimiento",
    "payments.payNow": "Pagar en Línea Ahora",

    // Fee Categories
    "fees.title": "Categorías de Tarifas",
    "fees.addCategory": "Agregar Categoría",
    "fees.name": "Nombre",
    "fees.nameEs": "Nombre (Español)",
    "fees.type": "Tipo",
    "fees.defaultAmount": "Monto Predeterminado",
    "fees.tuition": "Matrícula",
    "fees.books": "Libros",
    "fees.digitalInscription": "Inscripción Digital",
    "fees.physicalInscription": "Inscripción Física",
    "fees.damagedProperty": "Propiedad Dañada",
    "fees.misc": "Misceláneos",

    // Reminders
    "reminders.title": "Recordatorios",
    "reminders.pending": "Pendiente",
    "reminders.sent": "Enviado",
    "reminders.failed": "Fallido",
    "reminders.skipped": "Omitido",
    "reminders.scheduledAt": "Programado Para",
    "reminders.sentAt": "Enviado El",
    "reminders.channel": "Canal",
    "reminders.type": "Tipo",
    "reminders.processNow": "Procesar Recordatorios Pendientes",

    // Common
    "common.save": "Guardar",
    "common.cancel": "Cancelar",
    "common.edit": "Editar",
    "common.delete": "Eliminar",
    "common.view": "Ver",
    "common.search": "Buscar",
    "common.filter": "Filtrar",
    "common.all": "Todos",
    "common.loading": "Cargando...",
    "common.noData": "No se encontraron datos",
    "common.actions": "Acciones",
    "common.date": "Fecha",
    "common.amount": "Monto",
    "common.status": "Estado",
    "common.name": "Nombre",
    "common.notes": "Notas",
    "common.close": "Cerrar",
    "common.confirm": "Confirmar",
    "common.back": "Atrás",
    "common.yes": "Sí",
    "common.no": "No",
    "common.english": "Inglés",
    "common.spanish": "Español",
    "common.language": "Idioma",
  },
};

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem("app_language") as Language) ?? "en";
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("app_language", lang);
  }, []);

  const t = useCallback(
    (key: string) => {
      return translations[language][key] ?? translations["en"][key] ?? key;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
