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
