# PRODUCT.md — SAFENEST

> Persistent product truth for Impeccable design and engineering decisions.

## 1. Product Identity
- **Name:** SAFENEST
- **Tagline:** *"YOU ARE NOT ALONE. WE HELP YOU FIND THE RIGHT SUPPORT."*
- **Domain:** Family Violence Assistance, Helpline Directory & Human-Coordinated Professional Connection Platform (India)
- **Operating Model:** Human-centered intermediary. SAFENEST does **not** automatically dispatch police or ambulances and does **not** use opaque automated matching without human review. Verified human Support Coordinators review requests, match survivors with vetted professionals (lawyers, counsellors, doctors, social workers, shelters/NGOs), and facilitate safe, confidential handoffs.

## 2. Primary Audiences & Emotional Context
1. **Help Seekers / Survivors (Anonymous or Registered)**
   - **Emotional state:** Potentially stressed, fatigued, fearful, or browsing discreetly on a shared device.
   - **Primary needs:** Immediate clarity, calm visual tone, zero judgement, instant access to real Indian emergency helplines (`112`, `181`, `1098`, `1930`, `15100`, `14567`, `14416`), optional anonymous support requests without forced ID/photo uploads, and a reliable Quick Exit (`Esc×2`).
2. **Third-Party Supporters (Friends, Family, Neighbours, Healthcare Staff)**
   - **Primary needs:** Clear scenario-based guidance (Scenarios A–J), safety planning, and honest reporting options distinguishing firsthand knowledge from suspected harm.
3. **Human Support Coordinators**
   - **Primary needs:** Calm, scannable case triage queue, urgency indicators, matching engine visibility, safeguarding notes, and secure participant messaging.
4. **Verified Professionals & Supervisors/Admins**
   - **Primary needs:** Credential verification workflow, availability control, pre-screened referral acceptance/decline, and transparent auditability.

## 3. Core Functional & Safety Constraints
- **Trauma-Informed UX:** Never alarmist, never clinical/cold, never gamified. Avoid flashing animations, aggressive popups, or overwhelming walls of text.
- **Immediate Danger First:** Emergency dial actions (`112`, `181`, `1098`) and Quick Exit (`Esc×2`) must remain permanently accessible in the top bar without competing with primary page content.
- **Honest Safety Language:** Always clarify that Quick Exit redirects to a neutral search page (`google.com/search?q=weather+today`) and clears `sessionStorage`, but cannot guarantee clearing browser history, router logs, or device-level spyware.
- **Bilingual Accessibility:** Full English (`en`) and Hindi (`hi` / Devanagari) support. Typography and layout must render both Latin and Devanagari scripts cleanly without clipping or cramped line-height.
- **Print-Safe Guidance:** Safety planning and helpline resources should hide navigation chrome (`.no-print`) when printed.

## 4. Key Terminology
- **Help Seeker / Survivor** (never "user ticket" or "customer")
- **Support Request / Case** (tracked via Reference ID e.g. `SN-2026-1001` + optional PIN for anonymous lookup)
- **Human Support Coordinator** (verified intermediary reviewing cases)
- **Verified Professional** (admin-vetted lawyer, counsellor, doctor, social worker, or shelter/NGO contact)
- **Quick Exit (`Esc×2`)** (instant neutral redirect)
