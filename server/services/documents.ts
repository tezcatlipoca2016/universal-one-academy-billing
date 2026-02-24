import type { Parent, Invoice, Payment } from "../../drizzle/schema";

// ─── Receipt PDF Generation ───────────────────────────────────────────────────
// We generate HTML and convert to PDF using a simple approach

interface ReceiptData {
  invoice: Invoice;
  payment: Partial<Payment> & { amount: string; method: string };
  parent: Parent;
}

export async function generateReceiptPDF(data: ReceiptData): Promise<Buffer> {
  const { invoice, payment, parent } = data;
  const html = buildReceiptHTML(data);

  // Use puppeteer-like approach via HTML to PDF
  // Since we can't use puppeteer in production, we'll create a structured HTML receipt
  // and return it as a buffer that can be served as HTML or converted
  return Buffer.from(html, "utf-8");
}

function buildReceiptHTML(data: ReceiptData): string {
  const { invoice, payment, parent } = data;
  const paymentDate = payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : new Date().toLocaleDateString();
  const methodLabels: Record<string, string> = {
    stripe: "Online Payment (Stripe)",
    paypal: "PayPal",
    cash_app: "Cash App",
    dolla: "Dolla App",
    bank_transfer: "Bank Transfer",
    cash: "Cash",
    other: "Other",
  };

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Receipt - ${invoice.invoiceNumber}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 600px; margin: 40px auto; color: #333; }
    .header { text-align: center; border-bottom: 2px solid #1a3a5c; padding-bottom: 20px; margin-bottom: 30px; }
    .school-name { font-size: 24px; font-weight: bold; color: #1a3a5c; }
    .receipt-title { font-size: 18px; color: #666; margin-top: 5px; }
    .receipt-number { font-size: 14px; color: #999; }
    .section { margin-bottom: 20px; }
    .section-title { font-size: 14px; font-weight: bold; color: #1a3a5c; border-bottom: 1px solid #eee; padding-bottom: 5px; margin-bottom: 10px; }
    .row { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 14px; }
    .total-row { font-weight: bold; font-size: 16px; border-top: 2px solid #1a3a5c; padding-top: 10px; margin-top: 10px; }
    .paid-stamp { text-align: center; margin: 30px 0; }
    .paid-badge { display: inline-block; border: 3px solid #22c55e; color: #22c55e; font-size: 28px; font-weight: bold; padding: 10px 30px; border-radius: 8px; transform: rotate(-5deg); }
    .footer { text-align: center; font-size: 12px; color: #999; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <img src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663029268014/rCXlmhFfcKjeWvxI.png" alt="Universal One International Academy" style="width:80px;height:80px;object-fit:contain;margin-bottom:10px;" />
    <div class="school-name">Universal One International Academy</div>
    <div class="receipt-title">PAYMENT RECEIPT</div>
    <div class="receipt-number">Receipt for Invoice: ${invoice.invoiceNumber}</div>
  </div>

  <div class="section">
    <div class="section-title">Billed To</div>
    <div class="row"><span>${parent.firstName} ${parent.lastName}</span></div>
    ${parent.email ? `<div class="row"><span>${parent.email}</span></div>` : ""}
    ${parent.phone ? `<div class="row"><span>${parent.phone}</span></div>` : ""}
  </div>

  <div class="section">
    <div class="section-title">Payment Details</div>
    <div class="row"><span>Payment Date:</span><span>${paymentDate}</span></div>
    <div class="row"><span>Payment Method:</span><span>${methodLabels[payment.method] ?? payment.method}</span></div>
    ${payment.transactionReference ? `<div class="row"><span>Transaction Ref:</span><span>${payment.transactionReference}</span></div>` : ""}
    <div class="row"><span>Invoice Period:</span><span>${invoice.periodLabel ?? "—"}</span></div>
    <div class="row"><span>Invoice Due Date:</span><span>${new Date(invoice.dueDate).toLocaleDateString()}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Amount</div>
    <div class="row"><span>Invoice Total:</span><span>${new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(parseFloat(invoice.totalAmount))} MXN</span></div>
    <div class="row"><span>Previously Paid:</span><span>${new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(parseFloat(invoice.paidAmount ?? "0") - parseFloat(payment.amount))} MXN</span></div>
    <div class="row total-row"><span>This Payment:</span><span>${new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(parseFloat(payment.amount))} MXN</span></div>
    <div class="row"><span>Balance Remaining:</span><span>${new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(Math.max(0, parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount ?? "0")))} MXN</span></div>
  </div>

  <div class="paid-stamp">
    <div class="paid-badge">PAID</div>
  </div>

  <div class="footer">
    <p>Thank you for your payment. This receipt was generated automatically.</p>
    <p>Universal One International Academy | Generated on ${new Date().toLocaleDateString()}</p>
  </div>
</body>
</html>`;
}

// ─── Thank You Letter Generation ──────────────────────────────────────────────
interface ThankYouData {
  parent: Parent;
  invoice: Invoice;
  paymentAmount: number;
  language: "en" | "es";
}

export function generateThankYouLetterContent(data: ThankYouData): string {
  const { parent, invoice, paymentAmount, language } = data;
  const date = new Date().toLocaleDateString(language === "es" ? "es-ES" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  if (language === "es") {
    return `Estimado/a ${parent.firstName} ${parent.lastName},

Fecha: ${date}

Nos complace confirmar la recepción de su pago de ${new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(paymentAmount)} MXN correspondiente a la factura ${invoice.invoiceNumber}${invoice.periodLabel ? ` (${invoice.periodLabel})` : ""}.

En la Academia Internacional Universal One, valoramos profundamente su compromiso con la educación de su hijo/a y su puntualidad en los pagos. Su apoyo nos permite continuar brindando una educación de calidad excepcional.

Si tiene alguna pregunta sobre su cuenta o necesita asistencia adicional, no dude en comunicarse con nuestra oficina administrativa.

Con gratitud,

Equipo Administrativo
Academia Internacional Universal One`;
  }

  return `Dear ${parent.firstName} ${parent.lastName},

Date: ${date}

We are pleased to confirm receipt of your payment of ${new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(paymentAmount)} MXN for invoice ${invoice.invoiceNumber}${invoice.periodLabel ? ` (${invoice.periodLabel})` : ""}.

At Universal One International Academy, we deeply value your commitment to your child's education and your promptness in fulfilling your financial obligations. Your support enables us to continue providing exceptional quality education.

If you have any questions about your account or need additional assistance, please do not hesitate to contact our administrative office.

With gratitude,

Administrative Team
Universal One International Academy`;
}

// ─── Reminder Email Templates ─────────────────────────────────────────────────
interface ReminderData {
  parent: Parent;
  invoice: Invoice;
  daysOverdue: number;
  language: "en" | "es";
}

export function generateReminderContent(data: ReminderData): { subject: string; body: string } {
  const { parent, invoice, daysOverdue, language } = data;
  const balance = (parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount ?? "0")).toFixed(2);
  const dueDate = new Date(invoice.dueDate).toLocaleDateString(language === "es" ? "es-ES" : "en-US");

  if (language === "es") {
    if (daysOverdue < 0) {
      return {
        subject: `Recordatorio de Pago - Vence en ${Math.abs(daysOverdue)} días | ${invoice.invoiceNumber}`,
        body: `Estimado/a ${parent.firstName} ${parent.lastName},\n\nLe recordamos amablemente que su pago de $${balance} vence el ${dueDate} (en ${Math.abs(daysOverdue)} días).\n\nFactura: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPor favor realice su pago a tiempo para evitar cargos por mora.\n\nAtentamente,\nAcademia Internacional Universal One`,
      };
    } else if (daysOverdue === 0) {
      return {
        subject: `Su Pago Vence HOY | ${invoice.invoiceNumber}`,
        body: `Estimado/a ${parent.firstName} ${parent.lastName},\n\nSu pago de $${balance} vence HOY.\n\nFactura: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPor favor realice su pago hoy para evitar cargos por mora.\n\nAtentamente,\nAcademia Internacional Universal One`,
      };
    } else if (daysOverdue >= 30) {
      return {
        subject: `AVISO IMPORTANTE: Pago con ${daysOverdue} días de atraso | ${invoice.invoiceNumber}`,
        body: `Estimado/a ${parent.firstName} ${parent.lastName},\n\nSu pago de $${balance} tiene ${daysOverdue} días de atraso.\n\nDEBIDO AL SALDO PENDIENTE, su hijo/a será trasladado/a a clases en línea hasta que se regularice el pago.\n\nFactura: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPor favor comuníquese con nuestra oficina inmediatamente.\n\nAtentamente,\nAcademia Internacional Universal One`,
      };
    } else {
      return {
        subject: `Pago Atrasado - ${daysOverdue} días | ${invoice.invoiceNumber}`,
        body: `Estimado/a ${parent.firstName} ${parent.lastName},\n\nSu pago de $${balance} tiene ${daysOverdue} días de atraso.\n\nFactura: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPor favor realice su pago lo antes posible para evitar consecuencias adicionales.\n\nAtentamente,\nAcademia Internacional Universal One`,
      };
    }
  }

  // English
  if (daysOverdue < 0) {
    return {
      subject: `Payment Reminder - Due in ${Math.abs(daysOverdue)} days | ${invoice.invoiceNumber}`,
      body: `Dear ${parent.firstName} ${parent.lastName},\n\nThis is a friendly reminder that your payment of $${balance} is due on ${dueDate} (in ${Math.abs(daysOverdue)} days).\n\nInvoice: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPlease make your payment on time to avoid late fees.\n\nSincerely,\nUniversal One International Academy`,
    };
  } else if (daysOverdue === 0) {
    return {
      subject: `Payment Due TODAY | ${invoice.invoiceNumber}`,
      body: `Dear ${parent.firstName} ${parent.lastName},\n\nYour payment of $${balance} is due TODAY.\n\nInvoice: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPlease make your payment today to avoid late fees.\n\nSincerely,\nUniversal One International Academy`,
    };
  } else if (daysOverdue >= 30) {
    return {
      subject: `IMPORTANT NOTICE: Payment ${daysOverdue} Days Overdue | ${invoice.invoiceNumber}`,
      body: `Dear ${parent.firstName} ${parent.lastName},\n\nYour payment of $${balance} is ${daysOverdue} days overdue.\n\nDUE TO THE OUTSTANDING BALANCE, your child will be transitioned to online-only classes until payment is received.\n\nInvoice: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPlease contact our office immediately.\n\nSincerely,\nUniversal One International Academy`,
    };
  } else {
    return {
      subject: `Payment Overdue - ${daysOverdue} Days | ${invoice.invoiceNumber}`,
      body: `Dear ${parent.firstName} ${parent.lastName},\n\nYour payment of $${balance} is ${daysOverdue} days overdue.\n\nInvoice: ${invoice.invoiceNumber}${invoice.periodLabel ? ` - ${invoice.periodLabel}` : ""}\n\nPlease make your payment as soon as possible to avoid further consequences.\n\nSincerely,\nUniversal One International Academy`,
    };
  }
}
