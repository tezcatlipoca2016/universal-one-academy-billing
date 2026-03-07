import nodemailer from "nodemailer";

/**
 * Shared email service for Universal One International Academy.
 * Uses Namecheap Private Email SMTP (mail.privateemail.com:465 SSL).
 * All emails are sent from Contact@universaloneacademy.com.
 */

function createTransporter() {
  const host = process.env.SMTP_HOST || "mail.privateemail.com";
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const user = process.env.SMTP_USER || "Contact@universaloneacademy.com";
  const pass = process.env.SMTP_PASS || "";
  const fromName = process.env.SMTP_FROM_NAME || "Universal One International Academy";

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465 (SSL), false for 587 (TLS/STARTTLS)
    auth: { user, pass },
    from: `"${fromName}" <${user}>`,
  });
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

const FROM_ADDRESS = `"${process.env.SMTP_FROM_NAME || "Universal One International Academy"}" <${process.env.SMTP_USER || "Contact@universaloneacademy.com"}>`;

/**
 * Send an email via Namecheap SMTP.
 * Returns { success: true, messageId } on success or { success: false, error } on failure.
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  try {
    const transporter = createTransporter();
    const toAddresses = Array.isArray(options.to) ? options.to.join(", ") : options.to;

    const info = await transporter.sendMail({
      from: FROM_ADDRESS,
      to: toAddresses,
      subject: options.subject,
      html: options.html,
      text: options.text || stripHtml(options.html),
      replyTo: options.replyTo || process.env.SMTP_USER,
      attachments: options.attachments,
    });

    console.log(`[Email] Sent to ${toAddresses} | Subject: "${options.subject}" | ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`[Email] Failed to send to ${options.to}:`, error);
    return { success: false, error };
  }
}

/**
 * Verify SMTP connection — used in tests and health checks.
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    const transporter = createTransporter();
    await transporter.verify();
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
    subject: `You're invited to join Universal One Academy — ${data.role}`,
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
