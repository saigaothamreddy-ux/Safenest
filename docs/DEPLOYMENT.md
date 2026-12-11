# SAFENEST Production Deployment Guide

## Pre-Deployment Security Checklist

1. **HTTPS Everywhere:** Serve both frontend and backend strictly over TLS/HTTPS behind a reverse proxy (Vercel/Cloudflare/Nginx) with HSTS enabled.
2. **Secrets & Environment Variables:**
   - Set `NODE_ENV=production` (disables synthetic dev account seeding and dev recovery token previews).
   - Generate a cryptographically random 64-byte `JWT_SECRET`.
   - Set `APP_ORIGIN` to your exact production frontend domain.
   - Configure `DATA_PROVIDER=supabase` with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. **Database & RLS Verification (Supabase):**
   - Run all three SQL migrations in `supabase/migrations/` in order.
   - Verify Row Level Security is enabled on all 20 tables in `public` and that the `case-attachments` bucket is set to **Private**.
   - Run Supabase Security Advisors (`supabase db advisors` or Dashboard → Advisors) to confirm zero exposed tables or insecure policies.
4. **Directory Hygiene:**
   - Remove or keep `is_synthetic_demo = false` on all production organizations and professionals; never publish invented credentials in production.
5. **External Providers (Optional):**
   - Email: Configure `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + verified sender domain.
   - SMS: Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`.
   - AI Assistant: Configure `AI_PROVIDER=gemini` (or `openai`) + API key if desired.

## Build & Run Commands

```bash
# Build both backend (dist/) and frontend (dist/)
npm run build

# Start production Express API
NODE_ENV=production npm --prefix server start
```

Deploy `client/dist` to Vercel, Netlify, or Cloudflare Pages with `VITE_API_BASE_URL` pointing to your production Express API URL.
