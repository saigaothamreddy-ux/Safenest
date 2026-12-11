# SAFENEST — Cross-Laptop Handoff Context

Use this file to resume work in a fresh Antigravity conversation on another laptop (`@HANDOFF.md continue from here`).

## 1. Project Overview
- **Project:** **SAFENEST** — Family Violence Assistance, Helpline & Professional Connection Platform (India)
- **Tagline:** *"YOU ARE NOT ALONE. WE HELP YOU FIND THE RIGHT SUPPORT."*
- **Stack:**
  - Frontend (`/client`): React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide icons, OpenStreetMap + Leaflet maps, English (`en`) & Hindi (`hi`) i18n, all **24 required pages** + 4 role dashboards.
  - Backend (`/server`): Node.js, Express, TypeScript, Zod validation, Helmet, tiered rate limiting, Multer private uploads, scrypt password hashing, JWT session revocation, Vitest + Supertest suite (`7/7` passing).
  - Database (`/supabase`): 3 PostgreSQL migrations applied live to Supabase (19 core tables + `case_attachments`, strict Row Level Security, private `case-attachments` storage bucket, verified Indian helplines).

## 2. Live Supabase Status (Already Provisioned & Verified)
- **Project Name:** `turbo-rotary-phone`
- **Project Ref:** `htjznttyehsqtectculk`
- **Project URL:** `https://htjznttyehsqtectculk.supabase.co`
- **Applied Migrations:**
  1. `safenest_schema` (all 20 tables, foreign keys, 24 indexes, `updated_at` triggers)
  2. `safenest_rls_storage` (RLS on all 20 tables, `private` schema helpers, Data API grants, private storage bucket)
  3. `safenest_seed` (7 verified Indian helplines: `112`, `181`, `1098`, `1930`, `15100`, `14567`, `14416`; 5 organizations; 6 verified map locations)
- **Verification Completed:**
  - Supabase Security Advisor: `0` security warnings/lints.
  - Live REST + RLS verified: public reads return helplines/locations/organizations; anonymous access to `cases` and `audit_logs` is denied.
- **Pending Optional Keys (in `.env`, NOT committed to git):**
  - `SUPABASE_SERVICE_ROLE_KEY` (optional, for server-side admin Supabase writes)
  - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (SMS)
  - `AI_PROVIDER=gemini` + `GEMINI_API_KEY` (or OpenAI) for optional AI categorization
  - `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` (Email notifications)

## 3. Verification Status on Previous Laptop
- `npm run typecheck`: Passing (0 errors in `server` & `client`)
- `npm run build`: Passing
- `npm test`: `7/7` passing (`server/src/__tests__/safenest.test.ts`)
- Live Browser Walkthrough Verified: Home (EN/HI toggle + Quick Exit + Emergency Strip), `/emergency` (live Supabase helplines), `/shelters` (Leaflet map + 6 centres), `/auth` → `/dashboard/coordinator` (`SN-2026-1001` Scenario C + matching engine).

## 4. Synthetic Local Dev Test Accounts (`NODE_ENV !== 'production'`)
Password for all: `SafeNest@123`
- Victim: `victim@demo.safenest.local` (and `victim2@demo.safenest.local`)
- Support Coordinator: `coordinator@demo.safenest.local`
- Verified Professionals: `lawyer@demo.safenest.local`, `counsellor@demo.safenest.local`, `doctor@demo.safenest.local`, `socialworker@demo.safenest.local`
- Supervisor / Admin: `admin@demo.safenest.local`
- Emergency Support Admin: `emergency@demo.safenest.local`
- Seeded anonymous lookup case: Ref `SN-2026-1001`, PIN `4829`

## 5. Exact Next Steps to Resume
1. Run `npm run install:all` and `npm run dev` on this laptop.
2. Run **Impeccable** design elevation on SAFENEST frontend:
   - Detector already flagged `Inter` (`overused-font`) in `client/src/index.css`.
   - Start with `/impeccable init` (create `PRODUCT.md`), then `/impeccable critique` or `/impeccable polish` to elevate typography, layout rhythm, and craft while preserving the warm cream (`#FAF6F0`) & espresso brown (`#3E2D23`) sanctuary palette.
   - Optionally install the Impeccable hook (`/impeccable hooks`) if desired.
