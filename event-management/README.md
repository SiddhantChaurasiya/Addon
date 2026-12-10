# EventForge — Event Management & Registration Platform (MVP)

A full-stack event management and participant registration platform built for **Core Modules 1–9** where organizations sign up, create events, design no-code landing pages, build dynamic registration forms, configure free ticket categories with atomic seat capacity, publish public event links, send confirmation emails, and manage/export participant lists.

## Tech Stack & Rationale

- **Frontend**: React 19 + Vite + JavaScript — fast HMR, lightweight bundle, component-driven UI.
- **Styling**: Tailwind CSS v4 + shadcn/ui-style primitives (`clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`) — accessible, responsive UI across mobile, tablet, and desktop.
- **Routing**: React Router v7 — clean separation of public event routes and protected organization routes.
- **Backend / Database**: Supabase (PostgreSQL + Supabase Auth + Row Level Security + Storage) — relational integrity for events, ticket categories, and registrations; PostgreSQL `FOR UPDATE` row locking for atomic registration; strict server-side multi-tenant isolation via RLS.
- **Email**: Resend via Vercel Serverless Function (`api/send-confirmation.js`) — keeps `RESEND_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` strictly on the server.
- **Deployment**: Vercel (`vercel.json` SPA rewrites + `/api/*` serverless routing).

## Database Schema

See [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) for the full DDL, RLS policies, storage buckets, and RPC functions (`register_participant`, `get_registration_confirmation`).

- `organizations` (`id` PK -> `auth.users.id`, `name`, `email`, `phone`, `logo_url`, `description`)
- `events` (`id` PK, `organization_id` FK -> `organizations.id`, `slug` UNIQUE, `title`, `description`, `category`, `event_date`, `start_time`, `end_time`, `mode`, `venue_name`, `venue_address`, `meeting_url`, `organizer_name`, `contact_email`, `contact_phone`, `banner_url`, `logo_url`, `status`, `max_registrations`, `registration_start`, `registration_end`, `landing_page_config` JSONB, `form_schema` JSONB)
- `ticket_categories` (`id` PK, `event_id` FK -> `events.id`, `name`, `description`, `quantity`, `registered_count`, `sort_order`, `is_active`)
- `registrations` (`id` PK, `registration_code` UNIQUE, `event_id` FK -> `events.id`, `ticket_category_id` FK -> `ticket_categories.id`, `participant_name`, `participant_email`, `participant_phone`, `form_responses` JSONB, `status`, `email_sent`)

## Local Setup

1. **Create a Supabase project** and run `supabase/migrations/001_initial_schema.sql` in the **SQL Editor**.
2. **Install dependencies**:
   ```bash
   cd event-management
   npm install
   ```
3. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase keys (and Resend keys for serverless email testing).
4. **Run locally**:
   ```bash
   npm run dev
   ```
   *(To test `/api/send-confirmation` locally, run `npx vercel dev`.)*
5. **Run unit tests**:
   ```bash
   npm test
   ```

## Features Completed (Modules 1–9)

- **Module 1**: Organization sign-up (with logo upload), login, logout, and server-enforced RLS isolation.
- **Module 2**: Organization dashboard with event/registration metrics, upcoming/past events, recent registrations, and quick create action.
- **Module 3**: Event creation & editing with schedule, online/offline/hybrid mode, venue/meeting link, and banner/logo uploads.
- **Module 4**: No-code landing page builder with theme colors, font selector, hero highlights, ordered JSON sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), up/down reordering, and live preview.
- **Module 5**: Dynamic registration form builder supporting all 9 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), mandatory toggles, custom options, and client+server validation.
- **Module 6**: Multiple free ticket categories per event, per-category quantities, overall `max_registrations`, registration start/end dates, and automatic sold-out/closed cutoffs.
- **Module 7**: Unique readable public URLs (`/event/:slug`) with publish, unpublish, and close registration controls.
- **Module 8**: Atomic PostgreSQL `register_participant` RPC, unique registration IDs (`REG-...`), confirmation page, and Resend confirmation email integration.
- **Module 9**: Per-event stats, participant search (name/email/phone), filter by ticket category & date, full response modal, and formula-safe RFC 4180 CSV export.

## Assumptions

- All registrations are free (no payment gateway).
- Confirmation emails require `RESEND_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` configured in Vercel environment variables; if absent, registrations still succeed atomically and display the confirmation ID.
- Bonus features (Admin Panel, QR tickets, drag-and-drop reordering, file upload form fields, and charts) are intentionally omitted in favor of a complete, reliable Core MVP.
