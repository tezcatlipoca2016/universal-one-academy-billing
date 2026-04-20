import { Resend } from "resend";

/**
 * Shared email service for Universal One International Academy.
 * Uses Resend API for reliable transactional email delivery.
 * All emails are sent from the configured FROM_ADDRESS.
 */

const FROM_NAME = process.env.SMTP_FROM_NAME || "Universal One International Academy";
const FROM_EMAIL = process.env.SMTP_USER || "Contact@universaloneacademy.com";
const FROM_ADDRESS = `${FROM_NAME} <${FROM_EMAIL}>`;

function getResend(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");
  return new Resend(apiKey);
}

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send an email via Resend API.
 * Returns { success: true, messageId } on success or { success: false, error } on failure.
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  try {
    const resend = getResend();
    const toAddresses = Array.isArray(options.to) ? options.to : [options.to];

    const payload: Parameters<typeof resend.emails.send>[0] = {
      from: FROM_ADDRESS,
      to: toAddresses,
      subject: options.subject,
      html: options.html,
      text: options.text || stripHtml(options.html),
      replyTo: options.replyTo || FROM_EMAIL,
    };

    // Resend attachments expect base64 content
    if (options.attachments && options.attachments.length > 0) {
      payload.attachments = options.attachments.map((att) => ({
        filename: att.filename,
        content:
          att.content instanceof Buffer
            ? att.content.toString("base64")
            : Buffer.isBuffer(att.content)
            ? (att.content as Buffer).toString("base64")
            : typeof att.content === "string"
            ? att.content
            : String(att.content),
      }));
    }

    const { data, error } = await resend.emails.send(payload);

    if (error) {
      console.error(`[Email] Resend error sending to ${toAddresses.join(", ")}:`, error);
      return { success: false, error: error.message };
    }

    console.log(`[Email] Sent to ${toAddresses.join(", ")} | Subject: "${options.subject}" | ID: ${data?.id}`);
    return { success: true, messageId: data?.id };
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`[Email] Failed to send to ${options.to}:`, error);
    return { success: false, error };
  }
}

/**
 * Verify Resend API key is configured — used in tests and health checks.
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return { success: false, error: "RESEND_API_KEY is not set" };
    // Attempt a lightweight API call to verify the key
    const resend = new Resend(apiKey);
    const { error } = await resend.domains.list();
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return { success: false, error };
  }
}

/** Strip HTML tags for plain-text fallback */
function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ─── Email Template Builders ────────────────────────────────────────────────

const ACADEMY_COLORS = {
  navy: "#1e3a5f",
  gold: "#c9a84c",
  lightBg: "#f8f9fa",
  text: "#333333",
};

function emailWrapper(content: string, lang: "en" | "es" = "en"): string {
  const footerEn = "Universal One International Academy | Contact@universaloneacademy.com";
  const footerEs = "Academia Internacional Universal One | Contact@universaloneacademy.com";
  return `
<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Universal One International Academy</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:24px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
        <!-- Header -->
        <tr>
          <td style="background:${ACADEMY_COLORS.navy};padding:24px 32px;text-align:center;">
            <p style="margin:0;color:${ACADEMY_COLORS.gold};font-size:22px;font-weight:bold;letter-spacing:1px;">
              UNIVERSAL ONE INTERNATIONAL ACADEMY
            </p>
            <p style="margin:4px 0 0;color:#a0b4c8;font-size:12px;">Knowledge Seekers Welcome</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:32px;color:${ACADEMY_COLORS.text};font-size:15px;line-height:1.6;">
            ${content}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:${ACADEMY_COLORS.lightBg};padding:16px 32px;text-align:center;border-top:1px solid #e0e0e0;">
            <p style="margin:0;color:#888;font-size:12px;">${lang === "es" ? footerEs : footerEn}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export interface ReminderEmailData {
  parentName: string;
  studentName: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  daysOverdue?: number;
  paymentLinks?: {
    paypal?: string;
    cashApp?: string;
    dolla?: string;
    bankTransfer?: string;
    stripe?: string;
  };
  lang?: "en" | "es";
}

function paymentLinksHtml(links: ReminderEmailData["paymentLinks"] = {}, lang: "en" | "es" = "en"): string {
  const label = lang === "es" ? "Opciones de Pago" : "Payment Options";
  const items: string[] = [];
  if (links.stripe) items.push(`<a href="${links.stripe}" style="display:inline-block;margin:4px;padding:8px 16px;background:#635bff;color:#fff;border-radius:4px;text-decoration:none;font-size:13px;">💳 Pay Online</a>`);
  if (links.paypal) items.push(`<a href="${links.paypal}" style="display:inline-block;margin:4px;padding:8px 16px;background:#003087;color:#fff;border-radius:4px;text-decoration:none;font-size:13px;">PayPal</a>`);
  if (links.cashApp) items.push(`<a href="${links.cashApp}" style="display:inline-block;margin:4px;padding:8px 16px;background:#00d64f;color:#fff;border-radius:4px;text-decoration:none;font-size:13px;">Cash App</a>`);
  if (links.dolla) items.push(`<a href="${links.dolla}" style="display:inline-block;margin:4px;padding:8px 16px;background:#f5a623;color:#fff;border-radius:4px;text-decoration:none;font-size:13px;">Dolla App</a>`);
  if (links.bankTransfer) items.push(`<a href="${links.bankTransfer}" style="display:inline-block;margin:4px;padding:8px 16px;background:#1e3a5f;color:#fff;border-radius:4px;text-decoration:none;font-size:13px;">Bank Transfer</a>`);
  if (items.length === 0) return "";
  return `<div style="margin:20px 0;"><p style="font-weight:bold;margin-bottom:8px;">${label}:</p><div>${items.join("")}</div></div>`;
}

// ─── Invoice Email Template ─────────────────────────────────────────────────

export interface InvoiceEmailData {
  parentName: string;
  studentName?: string;
  invoiceNumber: string;
  totalAmount: string;
  paidAmount: string;
  balance: string;
  dueDate: string;
  issuedDate: string;
  periodLabel?: string;
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }>;
  // For family invoices: per-child grouped sections (overrides flat lineItems rendering)
  childSections?: Array<{
    studentName: string;
    subtotal: string;
    lineItems: Array<{
      description: string;
      quantity: number;
      unitPrice: string;
      totalPrice: string;
    }>;
  }>;
  paymentLinks?: {
    paypal?: string;
    cashApp?: string;
    dolla?: string;
    stripe?: string;
  };
  lang?: "en" | "es";
}

function buildLineItemRows(items: InvoiceEmailData["lineItems"]): string {
  return items
    .map(
      (item) =>
        `<tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e8e8e8;">${item.description}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e8e8e8;text-align:center;">${item.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e8e8e8;text-align:right;">${item.unitPrice}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e8e8e8;text-align:right;font-weight:bold;">${item.totalPrice}</td>
        </tr>`
    )
    .join("");
}

function buildChildSectionsHtml(sections: NonNullable<InvoiceEmailData["childSections"]>, lang: "en" | "es"): string {
  return sections
    .map(
      (child) => `
      <div style="margin:16px 0;border:1px solid #dde3ea;border-radius:6px;overflow:hidden;">
        <div style="background:#1e3a5f;padding:10px 14px;">
          <span style="color:#c9a84c;font-weight:bold;font-size:14px;">👤 ${child.studentName}</span>
          <span style="float:right;color:#a0b4c8;font-size:13px;">${lang === "es" ? "Subtotal" : "Subtotal"}: <strong style="color:#fff;">${child.subtotal}</strong></span>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f0f4f8;">
              <th style="padding:8px;text-align:left;color:#555;">${lang === "es" ? "Concepto" : "Description"}</th>
              <th style="padding:8px;text-align:center;color:#555;">${lang === "es" ? "Cant." : "Qty"}</th>
              <th style="padding:8px;text-align:right;color:#555;">${lang === "es" ? "Precio Unit." : "Unit Price"}</th>
              <th style="padding:8px;text-align:right;color:#555;">Total</th>
            </tr>
          </thead>
          <tbody>${buildLineItemRows(child.lineItems)}</tbody>
        </table>
      </div>`
    )
    .join("");
}

export function buildInvoiceEmail(data: InvoiceEmailData): { subject: string; html: string } {
  const lang = data.lang || "en";
  const links = paymentLinksHtml(data.paymentLinks, lang);
  const isFamily = data.childSections && data.childSections.length > 0;

  const lineItemsHtml = isFamily
    ? buildChildSectionsHtml(data.childSections!, lang)
    : `<table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
        <thead>
          <tr style="background:#1e3a5f;color:#fff;">
            <th style="padding:10px 8px;text-align:left;">${lang === "es" ? "Concepto" : "Description"}</th>
            <th style="padding:10px 8px;text-align:center;">${lang === "es" ? "Cant." : "Qty"}</th>
            <th style="padding:10px 8px;text-align:right;">${lang === "es" ? "Precio Unit." : "Unit Price"}</th>
            <th style="padding:10px 8px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${buildLineItemRows(data.lineItems)}</tbody>
      </table>`;

  const summaryTable = `
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr><td style="padding:8px;color:#666;">${lang === "es" ? "Total" : "Total"}</td><td style="padding:8px;text-align:right;font-weight:bold;font-size:16px;">${data.totalAmount}</td></tr>
      <tr><td style="padding:8px;color:#16a34a;">${lang === "es" ? "Pagado" : "Paid"}</td><td style="padding:8px;text-align:right;color:#16a34a;font-weight:bold;">${data.paidAmount}</td></tr>
      <tr style="background:#fef9c3;"><td style="padding:10px 8px;font-weight:bold;color:#92400e;">${lang === "es" ? "Saldo Pendiente" : "Balance Due"}</td><td style="padding:10px 8px;text-align:right;font-size:18px;font-weight:bold;color:#d97706;">${data.balance}</td></tr>
    </table>`;

  const dateInfo = lang === "es"
    ? `<p style="font-size:13px;color:#555;"><strong>Fecha de Emisi\u00f3n:</strong> ${data.issuedDate} &nbsp;|&nbsp; <strong>Vencimiento:</strong> ${data.dueDate}</p>`
    : `<p style="font-size:13px;color:#555;"><strong>Issued:</strong> ${data.issuedDate} &nbsp;|&nbsp; <strong>Due Date:</strong> ${data.dueDate}</p>`;

  const intro = lang === "es"
    ? `<p>Estimado/a <strong>${data.parentName}</strong>,</p>
       <p>${isFamily ? `Le enviamos la factura familiar <strong>${data.invoiceNumber}</strong>${data.periodLabel ? " \u2014 " + data.periodLabel : ""}.` : `Le enviamos los detalles de la factura <strong>${data.invoiceNumber}</strong>${data.studentName ? ` para <strong>${data.studentName}</strong>` : ""}.`}</p>`
    : `<p>Dear <strong>${data.parentName}</strong>,</p>
       <p>${isFamily ? `Please find below the family invoice <strong>${data.invoiceNumber}</strong>${data.periodLabel ? " \u2014 " + data.periodLabel : ""} covering all enrolled children.` : `Please find below the details for invoice <strong>${data.invoiceNumber}</strong>${data.studentName ? ` for <strong>${data.studentName}</strong>` : ""}.`}</p>`;

  const closing = lang === "es"
    ? `<p style="margin-top:24px;font-size:13px;color:#666;">Si tiene alguna pregunta, comun\u00edquese con la administraci\u00f3n.</p>`
    : `<p style="margin-top:24px;font-size:13px;color:#666;">If you have any questions, please contact the administration office.</p>`;

  const subject = lang === "es"
    ? `Factura ${data.invoiceNumber}${data.periodLabel ? " \u2014 " + data.periodLabel : ""}`
    : `Invoice ${data.invoiceNumber}${data.periodLabel ? " \u2014 " + data.periodLabel : ""}`;

  return {
    subject,
    html: emailWrapper(`${intro}${lineItemsHtml}${summaryTable}${dateInfo}${links}${closing}`, lang),
  };
}

export function buildReminderEmail(type: "7day" | "due" | "overdue" | "escalated", data: ReminderEmailData): { subject: string; html: string } {
  const lang = data.lang || "en";
  const links = paymentLinksHtml(data.paymentLinks, lang);

  if (lang === "es") {
    const subjects: Record<string, string> = {
      "7day": `Recordatorio: Pago próximo — ${data.studentName}`,
      "due": `⚠️ Pago vence HOY — ${data.studentName}`,
      "overdue": `🔴 Pago ATRASADO ${data.daysOverdue} días — ${data.studentName}`,
      "escalated": `🚨 AVISO IMPORTANTE: Clases en línea — ${data.studentName}`,
    };
    const bodies: Record<string, string> = {
      "7day": `<p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p>Le recordamos que el pago de colegiatura de <strong>${data.studentName}</strong> vence en <strong>7 días</strong>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Factura</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Monto</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.amount}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Fecha de vencimiento</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.dueDate}</strong></td></tr>
        </table>
        ${links}
        <p>Gracias por su puntualidad.</p>`,
      "due": `<p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p style="color:#c0392b;font-weight:bold;">El pago de colegiatura de ${data.studentName} vence <u>hoy</u>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Factura</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Monto</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.amount}</strong></td></tr>
        </table>
        ${links}
        <p>Por favor realice su pago hoy para evitar cargos por mora.</p>`,
      "overdue": `<p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p style="color:#c0392b;font-weight:bold;">El pago de colegiatura de ${data.studentName} lleva <strong>${data.daysOverdue} días de atraso</strong>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Factura</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Monto pendiente</td><td style="padding:8px;border:1px solid #e0e0e0;color:#c0392b;"><strong>${data.amount}</strong></td></tr>
        </table>
        ${links}
        <p>Le pedimos regularizar su situación a la brevedad posible.</p>`,
      "escalated": `<p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p style="color:#c0392b;font-weight:bold;">⚠️ Su cuenta lleva más de 30 días sin pago. A partir de ahora, <strong>${data.studentName}</strong> deberá asistir a clases en línea hasta que el saldo sea liquidado.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Saldo pendiente</td><td style="padding:8px;border:1px solid #e0e0e0;color:#c0392b;"><strong>${data.amount}</strong></td></tr>
        </table>
        ${links}
        <p>Comuníquese con nosotros para coordinar un plan de pago.</p>`,
    };
    return { subject: subjects[type], html: emailWrapper(bodies[type], "es") };
  }

  // English
  const subjects: Record<string, string> = {
    "7day": `Reminder: Upcoming Payment — ${data.studentName}`,
    "due": `⚠️ Payment Due TODAY — ${data.studentName}`,
    "overdue": `🔴 Payment OVERDUE ${data.daysOverdue} days — ${data.studentName}`,
    "escalated": `🚨 IMPORTANT NOTICE: Online Classes — ${data.studentName}`,
  };
  const bodies: Record<string, string> = {
    "7day": `<p>Dear <strong>${data.parentName}</strong>,</p>
      <p>This is a friendly reminder that the tuition payment for <strong>${data.studentName}</strong> is due in <strong>7 days</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Invoice</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Amount</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.amount}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Due Date</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.dueDate}</strong></td></tr>
      </table>
      ${links}
      <p>Thank you for your continued support of Universal One International Academy.</p>`,
    "due": `<p>Dear <strong>${data.parentName}</strong>,</p>
      <p style="color:#c0392b;font-weight:bold;">The tuition payment for ${data.studentName} is due <u>today</u>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Invoice</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Amount</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.amount}</strong></td></tr>
      </table>
      ${links}
      <p>Please complete your payment today to avoid any late fees.</p>`,
    "overdue": `<p>Dear <strong>${data.parentName}</strong>,</p>
      <p style="color:#c0392b;font-weight:bold;">The tuition payment for ${data.studentName} is <strong>${data.daysOverdue} days overdue</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Invoice</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Outstanding Balance</td><td style="padding:8px;border:1px solid #e0e0e0;color:#c0392b;"><strong>${data.amount}</strong></td></tr>
      </table>
      ${links}
      <p>Please contact us immediately to resolve this balance.</p>`,
    "escalated": `<p>Dear <strong>${data.parentName}</strong>,</p>
      <p style="color:#c0392b;font-weight:bold;">⚠️ Your account is more than 30 days past due. Effective immediately, <strong>${data.studentName}</strong> will attend classes online only until the outstanding balance is cleared.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Outstanding Balance</td><td style="padding:8px;border:1px solid #e0e0e0;color:#c0392b;"><strong>${data.amount}</strong></td></tr>
      </table>
      ${links}
      <p>Please contact us to arrange a payment plan.</p>`,
  };
  return { subject: subjects[type], html: emailWrapper(bodies[type], "en") };
}

export function buildThankYouEmail(data: {
  parentName: string;
  studentName: string;
  invoiceNumber: string;
  amount: string;
  paymentDate: string;
  lang?: "en" | "es";
}): { subject: string; html: string } {
  const lang = data.lang || "en";
  if (lang === "es") {
    return {
      subject: `✅ Pago Recibido — Gracias, ${data.parentName}`,
      html: emailWrapper(`
        <p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p>Con mucho gusto confirmamos la recepción de su pago para <strong>${data.studentName}</strong>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Factura</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Monto pagado</td><td style="padding:8px;border:1px solid #e0e0e0;color:#27ae60;"><strong>${data.amount}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Fecha de pago</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.paymentDate}</strong></td></tr>
        </table>
        <p>Gracias por su compromiso con la educación de su hijo/a. Su recibo está adjunto a este correo.</p>
        <p style="color:#1e3a5f;font-weight:bold;">¡Gracias por confiar en Universal One International Academy!</p>
      `, "es"),
    };
  }
  return {
    subject: `✅ Payment Received — Thank You, ${data.parentName}`,
    html: emailWrapper(`
      <p>Dear <strong>${data.parentName}</strong>,</p>
      <p>We are pleased to confirm receipt of your payment for <strong>${data.studentName}</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Invoice</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.invoiceNumber}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Amount Paid</td><td style="padding:8px;border:1px solid #e0e0e0;color:#27ae60;"><strong>${data.amount}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Payment Date</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.paymentDate}</strong></td></tr>
      </table>
      <p>Thank you for your continued investment in your child's education. Your receipt is attached to this email.</p>
      <p style="color:#1e3a5f;font-weight:bold;">Thank you for choosing Universal One International Academy!</p>
    `, "en"),
  };
}

export function buildTeamInviteEmail(data: {
  inviteeName: string;
  inviterName: string;
  role: string;
  inviteUrl: string;
}): { subject: string; html: string } {
  return {
    subject: `You're invited to join Universal One International Academy — ${data.role}`,
    html: emailWrapper(`
      <p>Hello <strong>${data.inviteeName}</strong>,</p>
      <p><strong>${data.inviterName}</strong> has invited you to join the <strong>Universal One International Academy</strong> staff portal as a <strong>${data.role}</strong>.</p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${data.inviteUrl}" style="display:inline-block;padding:14px 32px;background:#1e3a5f;color:#fff;border-radius:6px;text-decoration:none;font-size:16px;font-weight:bold;">
          Accept Invitation
        </a>
      </div>
      <p style="color:#888;font-size:13px;">This invitation link expires in 7 days. If you did not expect this invitation, you can safely ignore this email.</p>
    `, "en"),
  };
}

export function buildScholarshipWarningEmail(data: {
  parentName: string;
  studentName: string;
  violationType: string;
  violationDescription: string;
  severity: string;
  lang?: "en" | "es";
}): { subject: string; html: string } {
  const lang = data.lang || "en";
  const severityColor = data.severity === "critical" ? "#c0392b" : data.severity === "major" ? "#e67e22" : "#f39c12";

  if (lang === "es") {
    return {
      subject: `⚠️ Aviso de Beca — ${data.studentName}: ${data.violationType}`,
      html: emailWrapper(`
        <p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p>Le informamos que se ha registrado una violación a las condiciones de la beca de <strong>${data.studentName}</strong>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Tipo de violación</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.violationType}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Severidad</td><td style="padding:8px;border:1px solid #e0e0e0;color:${severityColor};"><strong>${data.severity.toUpperCase()}</strong></td></tr>
          <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Detalles</td><td style="padding:8px;border:1px solid #e0e0e0;">${data.violationDescription}</td></tr>
        </table>
        <p>Le pedimos atender esta situación a la brevedad. Acumular violaciones puede resultar en la suspensión o cancelación de la beca.</p>
        <p>Para más información, comuníquese con la administración.</p>
      `, "es"),
    };
  }
  return {
    subject: `⚠️ Scholarship Warning — ${data.studentName}: ${data.violationType}`,
    html: emailWrapper(`
      <p>Dear <strong>${data.parentName}</strong>,</p>
      <p>We are writing to inform you that a scholarship condition violation has been recorded for <strong>${data.studentName}</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Violation Type</td><td style="padding:8px;border:1px solid #e0e0e0;"><strong>${data.violationType}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Severity</td><td style="padding:8px;border:1px solid #e0e0e0;color:${severityColor};"><strong>${data.severity.toUpperCase()}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e0e0e0;color:#666;">Details</td><td style="padding:8px;border:1px solid #e0e0e0;">${data.violationDescription}</td></tr>
      </table>
      <p>Please address this matter promptly. Accumulating violations may result in scholarship suspension or revocation.</p>
      <p>Please contact the administration office for further information.</p>
    `, "en"),
  };
}

export function buildAbsenceNoticeEmail(data: {
  parentName: string;
  studentName: string;
  absenceDate: string;
  totalAbsences: number;
  notes?: string;
  lang?: "en" | "es";
}): { subject: string; html: string } {
  const lang = data.lang || "en";
  if (lang === "es") {
    return {
      subject: `📋 Aviso de Ausencia — ${data.studentName}`,
      html: emailWrapper(`
        <p>Estimado/a <strong>${data.parentName}</strong>,</p>
        <p>Le informamos que <strong>${data.studentName}</strong> estuvo <strong>ausente</strong> el día <strong>${data.absenceDate}</strong>.</p>
        <p>Total de ausencias registradas este período: <strong style="color:#c0392b;">${data.totalAbsences}</strong></p>
        ${data.notes ? `<p><strong>Notas:</strong> ${data.notes}</p>` : ""}
        <p>Si tiene alguna pregunta, por favor comuníquese con la administración.</p>
      `, "es"),
    };
  }
  return {
    subject: `📋 Absence Notice — ${data.studentName}`,
    html: emailWrapper(`
      <p>Dear <strong>${data.parentName}</strong>,</p>
      <p>This is to inform you that <strong>${data.studentName}</strong> was <strong>absent</strong> on <strong>${data.absenceDate}</strong>.</p>
      <p>Total absences recorded this period: <strong style="color:#c0392b;">${data.totalAbsences}</strong></p>
      ${data.notes ? `<p><strong>Notes:</strong> ${data.notes}</p>` : ""}
      <p>If you have any questions, please contact the administration office.</p>
    `, "en"),
  };
}

// ─── Receipt Email ────────────────────────────────────────────────────────────
export interface ReceiptEmailData {
  parentName: string;
  studentName?: string;           // optional — may be a family invoice
  invoiceNumber: string;
  paymentAmount: string;          // formatted, e.g. "$1,500.00 MXN"
  paymentMethod: string;          // human-readable, e.g. "Cash"
  paymentDate: string;            // formatted date string
  transactionRef?: string;
  invoiceTotal: string;
  paidToDate: string;
  balanceRemaining: string;
  receiptPdfUrl?: string;         // S3 link to PDF receipt
  customMessage?: string;         // admin-entered custom note
  headerText?: string;            // from template
  footerText?: string;            // from template
  paymentLinks?: Record<string, string>;
  lang?: "en" | "es";
}

export function buildReceiptEmail(data: ReceiptEmailData): { subject: string; html: string } {
  const lang = data.lang || "en";
  const isEs = lang === "es";

  const methodLabels: Record<string, { en: string; es: string }> = {
    stripe: { en: "Credit/Debit Card (Stripe)", es: "Tarjeta de Crédito/Débito (Stripe)" },
    paypal: { en: "PayPal", es: "PayPal" },
    cash_app: { en: "Cash App", es: "Cash App" },
    dolla: { en: "Dolla", es: "Dolla" },
    bank_transfer: { en: "Bank Transfer", es: "Transferencia Bancaria" },
    cash: { en: "Cash", es: "Efectivo" },
    other: { en: "Other", es: "Otro" },
  };
  const methodLabel = methodLabels[data.paymentMethod]?.[lang] ?? data.paymentMethod;

  const defaultHeader = isEs
    ? `Estimado/a <strong>${data.parentName}</strong>,`
    : `Dear <strong>${data.parentName}</strong>,`;

  const headerLine = data.headerText
    ? data.headerText.replace("{{parentName}}", data.parentName)
    : defaultHeader;

  const defaultFooter = isEs
    ? "Gracias por su pago. Si tiene alguna pregunta, comuníquese con la administración."
    : "Thank you for your payment. If you have any questions, please contact the administration office.";

  const footerLine = data.footerText ?? defaultFooter;

  const customBlock = data.customMessage
    ? `<div style="margin:20px 0;padding:14px 18px;background:#f0f7ff;border-left:4px solid #1e3a5f;border-radius:4px;">
        <p style="margin:0;font-size:14px;color:#1e3a5f;font-style:italic;">${data.customMessage.replace(/\n/g, "<br/>")}</p>
       </div>`
    : "";

  const pdfButton = data.receiptPdfUrl
    ? `<div style="text-align:center;margin:24px 0;">
        <a href="${data.receiptPdfUrl}" style="display:inline-block;padding:12px 28px;background:#1e3a5f;color:#fff;border-radius:6px;text-decoration:none;font-size:14px;font-weight:bold;">
          ${isEs ? "⬇ Descargar Recibo PDF" : "⬇ Download Receipt PDF"}
        </a>
       </div>`
    : "";

  const paymentLinksHtml = data.paymentLinks && Object.keys(data.paymentLinks).length > 0
    ? `<p style="font-size:13px;color:#555;margin-top:16px;">${isEs ? "Opciones de pago:" : "Payment options:"} ${
        Object.entries(data.paymentLinks)
          .map(([k, v]) => `<a href="${v}" style="color:#1e3a5f;">${k.charAt(0).toUpperCase() + k.slice(1)}</a>`)
          .join(" &nbsp;·&nbsp; ")
      }</p>`
    : "";

  const subject = isEs
    ? `✅ Recibo de Pago — Factura ${data.invoiceNumber}`
    : `✅ Payment Receipt — Invoice ${data.invoiceNumber}`;

  const html = emailWrapper(`
    <p>${headerLine}</p>
    <p>${isEs
      ? `Confirmamos la recepción de su pago. A continuación encontrará el resumen de su recibo.`
      : `We confirm receipt of your payment. Below is a summary of your receipt.`
    }</p>

    ${customBlock}

    <!-- Receipt Summary Box -->
    <div style="background:#f8f9fa;border:1px solid #dde3ea;border-radius:8px;overflow:hidden;margin:20px 0;">
      <div style="background:#1e3a5f;padding:12px 20px;">
        <span style="color:#c9a84c;font-weight:bold;font-size:15px;">
          ${isEs ? "🧾 Recibo de Pago" : "🧾 Payment Receipt"}
        </span>
        <span style="float:right;color:#a0b4c8;font-size:13px;">
          ${isEs ? "Factura" : "Invoice"}: <strong style="color:#fff;">${data.invoiceNumber}</strong>
        </span>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Monto Pagado" : "Amount Paid"}</td>
          <td style="padding:10px 20px;text-align:right;font-weight:bold;font-size:18px;color:#16a34a;">${data.paymentAmount}</td>
        </tr>
        <tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Método de Pago" : "Payment Method"}</td>
          <td style="padding:10px 20px;text-align:right;">${methodLabel}</td>
        </tr>
        <tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Fecha de Pago" : "Payment Date"}</td>
          <td style="padding:10px 20px;text-align:right;">${data.paymentDate}</td>
        </tr>
        ${data.transactionRef ? `<tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Referencia" : "Reference"}</td>
          <td style="padding:10px 20px;text-align:right;font-family:monospace;font-size:12px;">${data.transactionRef}</td>
        </tr>` : ""}
        ${data.studentName ? `<tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Estudiante" : "Student"}</td>
          <td style="padding:10px 20px;text-align:right;">${data.studentName}</td>
        </tr>` : ""}
        <tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Total Factura" : "Invoice Total"}</td>
          <td style="padding:10px 20px;text-align:right;">${data.invoiceTotal}</td>
        </tr>
        <tr style="border-bottom:1px solid #e8e8e8;">
          <td style="padding:10px 20px;color:#666;">${isEs ? "Total Pagado" : "Total Paid"}</td>
          <td style="padding:10px 20px;text-align:right;color:#16a34a;font-weight:bold;">${data.paidToDate}</td>
        </tr>
        <tr style="background:#fef9c3;">
          <td style="padding:12px 20px;font-weight:bold;color:#92400e;">${isEs ? "Saldo Pendiente" : "Balance Remaining"}</td>
          <td style="padding:12px 20px;text-align:right;font-size:16px;font-weight:bold;color:${parseFloat(data.balanceRemaining.replace(/[^0-9.-]/g, "")) <= 0 ? "#16a34a" : "#d97706"};">${
            parseFloat(data.balanceRemaining.replace(/[^0-9.-]/g, "")) <= 0
              ? (isEs ? "✅ PAGADO EN SU TOTALIDAD" : "✅ PAID IN FULL")
              : data.balanceRemaining
          }</td>
        </tr>
      </table>
    </div>

    ${pdfButton}
    ${paymentLinksHtml}
    <p style="margin-top:20px;">${footerLine}</p>
  `, lang);

  return { subject, html };
}
