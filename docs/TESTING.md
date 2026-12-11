# SAFENEST Testing & Security Verification Guide

## Synthetic Test Accounts (Local Development / Test Mode Only)

All local test accounts share the synthetic password **`SafeNest@123`** and are seeded **only when `NODE_ENV !== 'production'`**:

| Role | Email | Dashboard Route |
| :--- | :--- | :--- |
| Victim / Help Seeker | `victim@demo.safenest.local` | `/dashboard/user` |
| Victim 2 (Isolation Test) | `victim2@demo.safenest.local` | `/dashboard/user` |
| Support Coordinator | `coordinator@demo.safenest.local` | `/dashboard/coordinator` |
| Verified Lawyer | `lawyer@demo.safenest.local` | `/dashboard/professional` |
| Verified Counsellor | `counsellor@demo.safenest.local` | `/dashboard/professional` |
| Verified Doctor | `doctor@demo.safenest.local` | `/dashboard/professional` |
| Verified Social Worker | `socialworker@demo.safenest.local` | `/dashboard/professional` |
| Supervisor / Admin | `admin@demo.safenest.local` | `/dashboard/admin` |
| Emergency Support Admin | `emergency@demo.safenest.local` | `/dashboard/admin` |

Seeded synthetic case for anonymous lookup testing:
- **Reference Code:** `SN-2026-1001` | **Access PIN:** `4829`

---

## Running Automated Backend Security & Workflow Tests

```bash
cd /Users/balajiseemaan/Downloads/safenest
npm test
```

### Automated Coverage (`server/src/__tests__/safenest.test.ts`)
1. Verified Indian emergency helpline metadata (`112`, `181`, `1098`, `1930`, `15100`).
2. Login, session logout revocation (revoked JWT returns `401`), and password recovery flow.
3. Consent validation enforcement (missing informed consent rejected with `400`).
4. Anonymous intake without account, Scenario E child-abuse restricted safeguarding flag (`1098`), and PIN-protected lookup (`404` on wrong PIN).
5. End-to-end human coordination workflow: intake → coordinator assignment → deterministic matching → referral creation → professional acceptance → victim confirmation → authorized messaging.
6. Strict data isolation (IDOR prevention): Victim 2 and unassigned professionals receive `403 Forbidden` on case details and messages; professionals cannot message before accepting a referral.
7. Admin credential verification gate: newly registered professionals stay hidden from public directory until an Admin verifies them (`403` when non-admin attempts verification).
8. Scenario J escalation & Emergency Support Admin manual external-partner acceptance recording.
