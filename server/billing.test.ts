import { describe, expect, it } from "vitest";
import { generateReminderContent, generateThankYouLetterContent } from "./services/documents";
import type { Parent, Invoice } from "../drizzle/schema";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const mockParent: Parent = {
  id: 1,
  firstName: "Maria",
  lastName: "Rodriguez",
  email: "maria@example.com",
  phone: "555-1234",
  whatsappNumber: "555-1234",
  preferredLanguage: "en",
  preferredContact: "both",
  paypalEmail: null,
  cashAppTag: null,
  dollaTag: null,
  bankName: null,
  bankAccountLast4: null,
  bankRoutingNumber: null,
  accountStatus: "active",
  address: null,
  notes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockInvoice: Invoice = {
  id: 1,
  invoiceNumber: "INV-2025-001",
  parentId: 1,
  studentId: null,
  totalAmount: "500.00",
  paidAmount: "0",
  dueDate: new Date("2025-02-01"),
  issuedDate: new Date("2025-01-01"),
  status: "pending",
  periodLabel: "January 2025",
  notes: null,
  stripePaymentIntentId: null,
  stripeSessionId: null,
  receiptUrl: null,
  receiptKey: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// ─── Reminder Content Tests ───────────────────────────────────────────────────

describe("generateReminderContent", () => {
  it("generates 7-days-before reminder in English", () => {
    const { subject, body } = generateReminderContent({
      parent: mockParent,
      invoice: mockInvoice,
      daysOverdue: -7,
      language: "en",
    });
    expect(subject).toContain("7 days");
    expect(subject).toContain("INV-2025-001");
    expect(body).toContain("Maria Rodriguez");
    expect(body).toContain("$500.00");
  });

  it("generates due-today reminder in English", () => {
    const { subject, body } = generateReminderContent({
      parent: mockParent,
      invoice: mockInvoice,
      daysOverdue: 0,
      language: "en",
    });
    expect(subject).toContain("TODAY");
    expect(body).toContain("TODAY");
  });

  it("generates overdue reminder in English", () => {
    const { subject, body } = generateReminderContent({
      parent: mockParent,
      invoice: mockInvoice,
      daysOverdue: 15,
      language: "en",
    });
    expect(subject).toContain("15 Days");
    expect(body).toContain("15 days overdue");
  });

  it("generates 30-day escalation notice in English", () => {
    const { subject, body } = generateReminderContent({
      parent: mockParent,
      invoice: mockInvoice,
      daysOverdue: 30,
      language: "en",
    });
    expect(subject).toContain("IMPORTANT NOTICE");
    expect(body).toContain("online-only classes");
  });

  it("generates 7-days-before reminder in Spanish", () => {
    const { subject, body } = generateReminderContent({
      parent: mockParent,
      invoice: mockInvoice,
      daysOverdue: -7,
      language: "es",
    });
    expect(subject).toContain("Recordatorio");
    expect(body).toContain("Estimado/a");
  });

  it("generates escalation notice in Spanish", () => {
    const { subject, body } = generateReminderContent({
      parent: mockParent,
      invoice: mockInvoice,
      daysOverdue: 30,
      language: "es",
    });
    expect(subject).toContain("AVISO IMPORTANTE");
    expect(body).toContain("clases en línea");
  });
});

// ─── Thank You Letter Tests ───────────────────────────────────────────────────

describe("generateThankYouLetterContent", () => {
  it("generates English thank you letter", () => {
    const content = generateThankYouLetterContent({
      parent: mockParent,
      invoice: mockInvoice,
      paymentAmount: 500,
      language: "en",
    });
    expect(content).toContain("Dear Maria Rodriguez");
    expect(content).toContain("$500.00");
    expect(content).toContain("Universal One International Academy");
    expect(content).toContain("INV-2025-001");
  });

  it("generates Spanish thank you letter", () => {
    const content = generateThankYouLetterContent({
      parent: mockParent,
      invoice: mockInvoice,
      paymentAmount: 500,
      language: "es",
    });
    expect(content).toContain("Estimado/a Maria Rodriguez");
    expect(content).toContain("$500.00");
    expect(content).toContain("Academia Internacional Universal One");
  });

  it("includes period label in thank you letter", () => {
    const content = generateThankYouLetterContent({
      parent: mockParent,
      invoice: mockInvoice,
      paymentAmount: 500,
      language: "en",
    });
    expect(content).toContain("January 2025");
  });
});

// ─── Auth Logout Test (from template) ────────────────────────────────────────

import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type CookieCall = { name: string; options: Record<string, unknown> };
type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext; clearedCookies: CookieCall[] } {
  const clearedCookies: CookieCall[] = [];
  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  const ctx: TrpcContext = {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };
  return { ctx, clearedCookies };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({
      maxAge: -1,
      secure: true,
      sameSite: "none",
      httpOnly: true,
      path: "/",
    });
  });
});
