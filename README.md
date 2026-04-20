# Universal One Academy Billing

**Universal One Academy Billing** is a full-stack web application for managing school billing and operations. Based on the project structure, it includes functionality for dashboards, students, parents, invoices, payments, reminders, scholarships, attendance, fees, templates, Stripe integration, and email delivery.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, TypeScript |
| Backend | Express, tRPC, TypeScript |
| Database | MySQL-compatible database with Drizzle ORM |
| UI | Tailwind CSS, Radix UI, Recharts |
| Payments | Stripe |
| Email | Resend |

## Local development

1. Install dependencies with `pnpm install`.
2. Copy `.env.example` to `.env` and fill in the required values.
3. Start the development server with `pnpm dev`.
4. Run type checks with `pnpm check`.
5. Run tests with `pnpm test`.
6. Build for production with `pnpm build`.

## Environment variables

The application expects several environment variables for database access, authentication, email delivery, payment processing, and frontend configuration. A starter file is included as `.env.example`.

## Production notes

For a production deployment, the following services must be configured:

| Requirement | Purpose |
| --- | --- |
| MySQL database | Application data |
| Stripe account | Payments and webhook handling |
| Resend account | Transactional emails |
| OAuth configuration | Authentication |
| Public domain | Live access and callback URLs |

## GitHub upload notes

This repository is prepared for source control with environment files excluded by `.gitignore`. Before deploying publicly, confirm that no real credentials are committed and that production secrets are configured only in the hosting provider.
