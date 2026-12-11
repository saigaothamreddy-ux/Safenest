# SAFENEST — Family Violence Assistance, Helpline & Professional Connection Platform

> **"YOU ARE NOT ALONE. WE HELP YOU FIND THE RIGHT SUPPORT."**

SAFENEST is a full-stack, privacy-conscious human support coordination platform connecting people affected by family violence in India with verified lawyers, licensed counsellors, doctors, social workers, NGOs, shelters, and verified national emergency helplines.

> **Important Scope Notice:** SAFENEST is a human-support intermediary and does **not** replace police (`112`), hospitals, courts, statutory child-protection services (`1098` / CWC), or emergency responders.

---

## Architecture & Tech Stack

- **Frontend (`/client`):** React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, OpenStreetMap + Leaflet maps, English & Hindi (`en` / `hi`) i18n, and all 24 pages.
- **Backend (`/server`):** Node.js, Express, TypeScript, Zod validation, Helmet, tiered rate limiting, Multer validated private uploads, scrypt password hashing, JWT session expiry & revocation, and Vitest + Supertest integration tests.
- **Database (`/supabase`):** Complete Supabase PostgreSQL migrations (`19` core relational tables + `case_attachments`), strict Row Level Security (RLS) policies using private helper functions, private Storage bucket policies, and verified Indian helpline seed data.
- **Local Dev Storage (`DATA_PROVIDER=local`):** Uses Node's built-in persistent `node:sqlite` mirroring the exact relational schema so all workflows, dashboards, and tests run immediately out of the box before connecting a cloud Supabase project.

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
cd /Users/balajiseemaan/Downloads/safenest
cp .env.example .env
npm run install:all
```

### 2. Run Development Servers (API + Web)
```bash
npm run dev
```
- **Web App:** `http://localhost:5173`
- **REST API:** `http://localhost:4000/api/health`

### 3. Run Automated Tests & Typecheck
```bash
npm run typecheck
npm test
npm run build
```

---

## Connecting Your Supabase Cloud Project

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and execute the 3 migration files in order:
   - `supabase/migrations/20261211000001_safenest_schema.sql`
   - `supabase/migrations/20261211000002_safenest_rls_storage.sql`
   - `supabase/migrations/20261211000003_safenest_seed.sql`
3. Copy your project URL, `anon` key, and `service_role` key from **Project Settings → API** into `.env` (and `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` into `client/.env`):
   ```env
   DATA_PROVIDER=supabase
   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
4. Never commit `.env` or expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.

---

## Optional External Integrations (Environment Variables)

| Feature | Required Env Vars | Behaviour When Unconfigured |
| :--- | :--- | :--- |
| **Maps** | None (OpenStreetMap + Leaflet) | **Active out of the box** |
| **Email Notifications** | `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` | Clearly marked unavailable; dev password recovery returns a local token only in non-production |
| **Twilio SMS** | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Clearly marked `unavailable_unconfigured` (never leaks sensitive case text in previews) |
| **AI Categorizer (Assistant-Only)** | `AI_PROVIDER=gemini` + `GEMINI_API_KEY` (or `openai` + `OPENAI_API_KEY`) | Transparently falls back to keyword category hints labelled as unconfigured |

---

## Documentation Index

- [API Documentation](docs/API.md)
- [Testing & Synthetic Test Accounts](docs/TESTING.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)
