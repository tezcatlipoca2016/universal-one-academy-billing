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
