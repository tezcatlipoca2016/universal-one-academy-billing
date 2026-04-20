# Universal One Academy - Billing & Invoicing Platform TODO

## Phase 1: Architecture & Design
- [x] Initialize project scaffold (web-db-user)
- [x] Create todo.md and project plan
- [x] Design system tokens (colors, typography, spacing) — Academy navy + gold
- [x] Set up bilingual i18n context (EN/ES)

## Phase 2: Database Schema
- [x] Parents table (profile, contact, payment preferences, notes)
- [x] Students table (linked to parents, enrollment status)
- [x] Fee categories table (tuition, books, digital inscription, physical inscription, damages, misc)
- [x] Invoices table (per student/parent, due date, amount, status)
- [x] Invoice line items table (fee breakdown)
- [x] Payments table (amount, method, date, receipt reference)
- [x] Payment reminders table (scheduled, sent status, type)
- [x] Payment notes table (staff notes per parent/invoice)
- [x] Status history table (audit trail of status changes)
- [x] Database migrations pushed (pnpm db:push)

## Phase 3: Backend API
- [x] Parent CRUD procedures
- [x] Student CRUD procedures
- [x] Fee category management procedures
- [x] Invoice creation and management procedures
- [x] Payment recording procedures
- [x] Reminder scheduling and sending procedures
- [x] Receipt generation and storage procedures
- [x] Quarterly projection calculation procedures
- [x] Dashboard summary procedures
- [x] Thank you letter generation procedures
- [x] Fee breakdown analytics

## Phase 4: Dashboard Layout & Navigation
- [x] DashboardLayout with sidebar navigation
- [x] Language toggle (EN/ES) in sidebar
- [x] All navigation pages registered in App.tsx

## Phase 5: Parent & Student Management
- [x] Parent list page with debt status indicators (red for debt)
- [x] Parent profile page with full details and notes
- [x] Payment method preferences (PayPal, Cash App, Dolla, bank transfer links)
- [x] Student profiles linked to parents
- [x] Staff notes section per parent
- [x] Payment history timeline per parent
- [x] Status movement history

## Phase 6: Fee & Invoice Management
- [x] Fee categories management page
- [x] Invoice creation form (multi-line items)
- [x] Invoice list with status filters
- [x] Invoice detail page with line items, payments, reminders, history
- [x] Record payment against invoice
- [x] Payment method one-click links (PayPal, Cash App, Dolla)
- [x] Mark invoice as paid/partial/overdue

## Phase 7: Stripe Integration
- [x] Stripe SDK installed
- [x] Stripe checkout session for tuition/fees
- [x] Payment confirmation webhook handler
- [x] Auto-mark invoice as paid on Stripe success
- [x] "Pay Online" button on invoice detail page

## Phase 8: Automated Reminders & Escalation
- [x] Reminder scheduler (7 days before, on due date, every 3 days after up to 30 days)
- [x] Email reminder templates (EN/ES)
- [x] 1-month overdue escalation to online-only classes (notice in reminder)
- [x] Status escalation logic and visual indicators
- [x] Reminder list page with manual send/retry
- [x] Process Due Reminders bulk action

## Phase 9: Receipts, Storage & Projections
- [x] HTML receipt generation (with school branding)
- [x] Cloud storage upload for receipts (S3)
- [x] Receipt download links for parents and staff
- [x] Thank you letter generation (EN/ES) on full payment
- [x] Quarterly projection dashboard with bar chart
- [x] Monthly collections chart
- [x] Revenue by fee type pie chart
- [x] Quarterly summary table with collection rate
- [x] Outstanding balance summary

## Phase 10: Testing & Polish
- [x] Write vitest unit tests — 11 tests passing
- [x] Landing page with feature overview
- [x] TypeScript: 0 errors
- [x] Save checkpoint and deliver

## Pending / Future Enhancements
- [ ] WhatsApp integration (requires Twilio or WhatsApp Business API key)
- [ ] Email sending integration (requires SendGrid/Mailgun API key)
- [ ] Bulk invoice creation for all parents
- [ ] Export invoices/reports to CSV/Excel
- [ ] Parent portal (self-service payment view)

## New Features (Round 2)

- [x] Reminder pause/resume with mandatory note — schema column, backend procedure, UI dialog
- [x] Pause history log — track who paused, when, and why
- [x] Bulk email to late parents — multi-select on Parents page, group send dialog
- [x] Bulk email uses selected or custom template
- [x] Email template manager — CRUD templates with variable placeholders ({{parentName}}, {{amount}}, etc.)
- [x] WhatsApp template manager — CRUD templates with variable placeholders
- [x] Template preview with live variable substitution
- [x] Wire templates into reminder send and bulk email flows
- [x] Switch all currency display to Mexican Pesos (MXN / $) across dashboard, invoices, payments, receipts, reports

## New Features (Round 3)

- [x] Tuition tier system — base rate 15,000 MXN/month with discount tiers (Full, 10%, 20%, 25%, 50%, 75%, 100% scholarship)
- [x] Discount % and effective monthly amount shown on student profile
- [x] Tuition tier dropdown on student create/edit form
- [x] Invoice creation auto-populates tuition amount from student's tier
- [x] Scholarship tab in navigation — lists all scholarship students
- [x] Scholarship violation types: late payment, non-payment of inscription/books, excessive tardiness, low academic production, behavioral issues
- [x] Log violations per scholarship student with date, type, notes, and severity
- [x] Automated warning email templates for each violation type (EN/ES)
- [x] Scholarship status: Active, Warning, Probation, Revoked
- [x] Warning history timeline per student
- [x] Bulk warning send to multiple scholarship students

## New Features (Round 5 — Roles, Attendance, Access Control)

- [ ] Three-tier role system: super_admin, admin, staff
- [ ] Super Admin: full access to everything including all financial data
- [ ] Admin: access to most features, financial data hidden behind PIN (5150)
- [ ] Staff: no access to Payments, Reports, tuition amounts, or financial totals
- [ ] Team invite system: send invite by email with role selection
- [ ] Team Management page: list members, change roles, revoke access
- [ ] Role-based navigation: Staff sees only Parents, Students, Attendance, Reminders, Templates, Scholarships
- [ ] Backend procedures enforce role checks on financial queries
- [ ] PIN-protected (5150) amount reveal component for Admin-visible financial fields
- [ ] Attendance module: daily attendance calendar per student/class
- [ ] Mark attendance: present, absent, tardy, excused
- [ ] Attendance calendar view with color-coded days
- [ ] Absence counter per student with threshold alerts
- [ ] Automatic parent notification when student is absent or tardy
- [ ] Violation message templates for absences and tardiness
- [ ] Attendance report per student showing monthly summary
- [x] Custom amount entry in tuition tier dropdown — "Custom Amount" option shows a manual MXN input field
- [x] Three-tier role system: Super Admin, Admin, Staff
- [x] Team invite system with 7-day expiring links
- [x] Role-based nav: Staff cannot see financial pages
- [x] PIN-protected amount reveal (PIN: 5150) for Admin role
- [x] Attendance calendar view with click-to-cycle status
- [x] Bulk mark all present per day
- [x] Monthly summary table with attendance rate
- [x] Absence alerts for students with 3+ absences
- [x] Absence notice generator in EN/ES
- [x] JoinTeam invite acceptance page

## New Features (Round 6 — Email Delivery)

- [ ] Store Namecheap SMTP credentials as environment secrets
- [ ] Install nodemailer and wire Namecheap SMTP (mail.privateemail.com:465)
- [ ] Build shared email service (sendEmail helper) used across all flows
- [ ] Wire reminders: send real email on 7-day, due-day, and every-3-day overdue triggers
- [ ] Wire receipts: email PDF receipt to parent on payment recorded
- [ ] Wire bulk email: send to selected late parents via email service
- [ ] Wire scholarship warnings: email warning letter to parent on violation log
- [ ] Wire team invites: email invite link to new staff member
- [ ] Wire thank you letters: email thank you on full payment

## Bug Fixes

- [ ] Fix OAuth callback error ("OAuth callback failed") preventing user login

## Bug Fixes & Improvements (Round 7)

- [ ] Fix OAuth callback ECONNRESET — upgrade DB to keep-alive connection pool
- [ ] Auto-fill scholarship price when tuition tier is selected (e.g. 50% = 7,500 MXN auto-populated)
- [ ] Edit student profile (name, grade, tier, discount, notes)
- [ ] Delete student with confirmation dialog
- [ ] Edit parent profile (name, contact, payment preferences, notes)
- [ ] Delete parent with confirmation dialog (warns if has active invoices)

## Bug Fixes & Improvements (Round 7)

- [ ] Fix OAuth callback ECONNRESET — upgrade DB to keep-alive connection pool
- [ ] Expand tuition tiers: Full price, 10%, 20%, 30%, 40%, 50%, 60%, 70%, 80%, 90% discount + Custom Amount
- [ ] Auto-fill scholarship price when tier selected (e.g. 30% off = 10,500 MXN auto-populated)
- [ ] Custom amount field: enter exact MXN amount, auto-calculate discount %
- [ ] Edit student profile (name, grade, tier, discount, notes)
- [ ] Delete student with confirmation dialog
- [ ] Edit parent profile (name, contact, payment preferences, notes)
- [ ] Delete parent with confirmation dialog (warns if has active invoices)
- [ ] Delete individual parent with confirmation dialog
- [ ] Delete individual student with confirmation dialog
- [ ] Add 80%, 85%, 90% tiers and custom manual amount to Scholarships page tuition dropdown
- [ ] Add "Custom Scholarship" button on Scholarships page that opens grant dialog pre-set to Custom Amount tier

## New Features (Round 8 — Custom Fee & Communication Buttons)

- [x] Update app name from "Universal One" to "Universal One International Academy" across all files
- [x] Add Custom Fee type to invoice line items (user types own title + amount, like misc but fully custom)
- [x] Add visible Send Email button on parent cards and invoice pages with compose dialog
- [x] Add visible Send WhatsApp button on parent cards and invoice pages opening WhatsApp link
- [x] Ensure email/WhatsApp send actions are clearly labeled and functional throughout platform

## Bug Fix (Round 9 — SMTP Email Auth Error)

- [x] Fix SMTP authentication error 535 5.7.8 when sending emails to parents — switched to Resend API

## Bug Fix (Round 10 — Fee Category Edit/Delete)

- [x] Add Edit and Delete buttons to all Fee Category cards (not just Miscellaneous)

## Round 11 — App Title Rename

- [x] Change app title to "Uni1 Billing App" in browser tab, sidebar, and all UI references

## Round 12 — Invoice Status Indicators

- [x] Add prominent color-coded status indicators (Paid, Pending, Overdue, Partial) to every invoice in the list

## Round 13 — Quick Status Dropdown on Invoice Rows

- [x] Add a dropdown menu to each invoice row for quick status changes (Pending, Paid, Partial, Overdue, Cancelled)

## Round 14 — Invoice Activity Timeline

- [x] Add invoice_activity_log table to schema and push migration
- [x] Log status changes (timestamp, user name, from/to status) on every invoice update
- [x] Display activity timeline on the invoice detail page

## Round 15 — Payment Timeline & Auto Email Receipt

- [x] Log payment events in the Activity Timeline (amount, method, recorded-by name)
- [x] Auto-send email receipt to parent when invoice is marked as Paid
- [x] Render payment events distinctly from status changes in the timeline UI

## Round 16 — Parent Activity Timeline

- [x] Add getActivityByParent DB helper that fetches all statusHistory events across all parent invoices
- [x] Add parents.getActivity tRPC procedure
- [x] Display combined Activity Timeline tab on Parent Detail page

## Round 17 — Switch to Resend Email API

- [x] Install resend npm package
- [x] Rewrite server/services/email.ts to use Resend SDK instead of Nodemailer SMTP
- [x] Add RESEND_API_KEY secret
- [x] Test email delivery end-to-end

## Round 18 — Automatic Overdue Reminder Emails

- [x] Audit existing reminders schema, scheduler, and email flows
- [x] Build server-side cron job that runs daily and sends overdue reminder emails
- [x] Escalation logic: 3 days, 6 days, 9 days ... 30 days escalation (12 milestones)
- [x] Track last reminder sent date per invoice to avoid duplicate sends
- [x] Add auto-reminder status panel on Reminders page (last run, next run, emails sent)
- [x] Add manual "Run Now" trigger button for staff

## Round 19 — Estimated Tuition Tally & Student Offers

- [x] Add student_offers table to schema (studentId, parentId, termName, tuitionAmount, notes, status: pending/accepted/declined, createdAt)
- [x] Add getEstimatedMonthlyTuition DB helper (sum active students' tuition fee categories)
- [x] Add getStudentOffers / createOffer / updateOffer / convertOfferToEnrollment tRPC procedures
- [x] Add "Estimated Monthly Tuition Income" tally card to Dashboard (separate from invoice totals)
- [x] Add Offers button to each student card (create quote, view saved offers, convert to enrollment)
- [x] Offers do NOT count toward estimated tuition tally — placeholder only

## Round 20 — ReminderCron Connection Resilience

- [x] Add resetDbConnection() helper to db.ts to allow pool reset after hibernation
- [x] Wrap getOverdueInvoices and getPendingReminders in reminderCron with withRetry() auto-reconnect
- [x] All 12 vitest tests passing, 0 TypeScript errors

## Round 21 — Dashboard Role-Based Access Control

- [x] Hide Estimated Monthly Tuition Income tally from Staff role
- [x] Hide Total Outstanding and Total Collected cards from Staff role
- [x] Hide Quarterly Projections chart from Staff role
- [x] Hide Monthly Payment Trend chart from Staff role
- [x] Hide invoice amounts in Recent Activity list from Staff role
- [x] Wrap all financial amounts in ProtectedAmount component for Admin (PIN 5150) and Super Admin (no PIN)
- [x] Staff can only see: Total Parents, Total Students, Overdue Accounts count, invoice numbers, and status badges

## Round 22 — Invoice Email Auto-Fill with Full Details

- [x] Add buildInvoiceEmail template to email.ts (line items, amounts, due date, payment links)
- [x] Add sendInvoiceEmail tRPC procedure to invoices router (fetches all data, builds rich HTML email)
- [x] Replace blank compose dialog with one-click "Email Invoice" button in InvoiceDetail.tsx
- [x] Upgrade auto-send paid receipt to use rich buildInvoiceEmail template
- [x] All 12 vitest tests passing, 0 TypeScript errors

## Round 23 — Family Invoice (One Bill Per Family)

- [ ] Add isFamilyInvoice boolean flag to invoices schema (no schema change needed — use studentId=null + periodLabel to identify)
- [ ] Add createFamilyInvoice tRPC procedure: accepts parentId, dueDate, periodLabel, and per-student line items grouped by child
- [ ] Add "Create Family Invoice" button on ParentDetail page and Invoices page
- [ ] Build CreateFamilyInvoiceDialog: shows all children under parent, lets admin add fee line items per child, previews total
- [ ] Update buildInvoiceEmail to render per-child sections when multiple students are present
- [ ] Update InvoiceDetail.tsx to show per-child grouped line items when it's a family invoice
- [ ] All tests passing, 0 TypeScript errors

## Round 24 — Stronger Blur + PIN Change

- [x] Replace blur with solid dark overlay so numbers are completely invisible without PIN
- [x] Change Admin PIN from 5150 to 110413 (6-digit input)

## Round 25 — Payment Receipt System

- [ ] Add receipt_templates table to schema (id, name, subject, headerText, footerText, customFields JSON, updatedAt)
- [ ] Add DB helpers: getReceiptTemplate, upsertReceiptTemplate
- [ ] Add sendReceipt tRPC procedure (fetches payment + invoice + parent, builds HTML, sends email)
- [ ] Build buildReceiptEmail HTML template (branded, shows payment amount, date, method, invoice ref, custom message)
- [ ] Build SendReceiptDialog component (custom message textarea + send button) in InvoiceDetail and Payments pages
- [ ] Build Receipt Template Editor in Settings page (edit subject, header text, footer text, save)
- [ ] All tests passing, 0 TypeScript errors

## Round 26 — Collected Status + Reports Access Control

- [ ] Fix "Collected" status not showing after payment is recorded on Dashboard/Reports
- [ ] Add Collected total card to Dashboard (visible to Admin/Super Admin only)
- [ ] Add Collected breakdown to Reports Finance section
- [ ] Hide Finance Reports page entirely from Staff role (redirect or show access-denied)
- [ ] Hide Reports nav link from Staff in sidebar

## Round 26 — Collected Status, Dashboard Refresh, Staff Access

- [x] Fix student delete — cascade all dependent records (attendance, scholarships, offers, invoices, payments) before deleting student
- [x] Fix Dashboard "Total Collected" not refreshing after payment — invalidate dashboard queries on payment record success
- [x] Hide Finance Reports page from Staff — redirect to /dashboard if Staff role, queries disabled
- [x] Hide Reports nav link from Staff in sidebar (adminOnly flag)
- [x] All 12 vitest tests passing, 0 TypeScript errors

## Round 27 — Family Invoice Email & UI Grouping

- [x] Confirmed sendInvoiceEmail procedure correctly detects family invoices and groups line items by child
- [x] buildInvoiceEmail renders per-child sections with navy header, gold student name, subtotal, and line item table
- [x] InvoiceDetail page now shows per-child grouped sections for family invoices (navy header per child, subtotal, line items)
- [x] Regular (single-student) invoices still render the flat line items list unchanged
- [x] All 12 vitest tests passing, 0 TypeScript errors
