# SAFENEST REST API Documentation

Base URL (local): `http://localhost:4000/api`  
Authentication: `Authorization: Bearer <jwt_token>` (sessions expire automatically per `SESSION_TTL_MINUTES` and revoke immediately on logout).

---

## 1. Authentication & Privacy Preferences (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a `victim` or `professional` account (admin/coordinator roles cannot self-escalate). |
| `POST` | `/auth/login` | Public | Authenticate with email & password; returns JWT and user profile. |
| `POST` | `/auth/logout` | Authenticated | Revokes current session token (`jti`). |
| `POST` | `/auth/forgot-password` | Public | Issues a 30-minute one-time recovery token. |
| `POST` | `/auth/reset-password` | Public | Validates recovery token and updates scrypt password hash. |
| `GET` | `/auth/me` | Authenticated | Returns active user, victim/professional profile, and unread notification count. |
| `PUT` | `/auth/preferences` | Authenticated | Updates safe contact method, safe time window, notification settings, and retention days. |

---

## 2. Smart Support Request Intake (`/api/requests`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/requests/scenarios` | Public | Returns dedicated safeguarding playbooks for Scenarios A–J. |
| `POST` | `/requests` | Public / Auth | Submits 5-step support request (supports anonymous & third-party reports); creates case, access PIN, consent record, and notifies coordinators discreetly. |
| `POST` | `/requests/lookup` | Public | Anonymous status lookup requiring exact `reference_code` + 6-digit `access_pin`. |

---

## 3. Human Coordination & Case Management (`/api/cases`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/cases` | Authenticated | Strictly role-scoped case list (victims see only own cases; professionals see only referred cases). |
| `GET` | `/cases/:id` | Authorized participant | Case details, timeline, referrals, messages, attachments, and staff-only coordinator notes. |
| `POST` | `/cases/:id/assign-coordinator` | Coordinator / Admin | Assigns a human coordinator and moves case to `under_review`. |
| `PATCH` | `/cases/:id/status` | Staff (or owner closing) | Updates case across all 12 workflow statuses with audit history. |
| `POST` | `/cases/:id/continuation` | Victim owner | Confirms continuing with assigned professional (`support_in_progress`) or closes case (`closed_by_user`). |
| `POST` | `/cases/:id/notes` | Coordinator / Admin | Adds internal coordinator note or safeguarding alert (never shown to victims/external professionals). |
| `GET` | `/cases/:id/matches` | Coordinator / Admin | Runs deterministic multi-factor verified professional matching engine. |
| `POST` | `/cases/:id/referrals` | Coordinator / Admin | Sends human-reviewed referral invitation to a verified professional. |
| `POST` | `/cases/:id/escalate` | Coordinator / Admin / Emergency Admin | Triggers Scenario J escalation, notifies supervisors, and returns alternative professionals & verified helplines. |
| `POST` | `/cases/:id/emergency-partner` | Emergency Admin / Admin | Manually records whether an external emergency partner accepted a referral. |
| `POST` | `/cases/:id/attachments` | Authorized participant | Optional validated file upload (PDF/JPEG/PNG/TXT ≤ 10MB) to private storage. |

---

## 4. Professionals & Referrals (`/api/professionals`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/professionals` | Public | Verified-only professional directory with `category`, `district`, `language`, and `availability` filters. |
| `POST` | `/professionals/register` | Professional | Submits onboarding credentials (`verification_status = pending`). |
| `PATCH` | `/professionals/availability` | Professional | Updates `available` / `limited` / `unavailable` status and notes. |
| `GET` | `/professionals/me/referrals` | Professional | Lists only referrals addressed to the signed-in professional. |
| `PATCH` | `/professionals/referrals/:id` | Assigned Professional | Accepts, declines, or marks completed a referral. |
| `PATCH` | `/professionals/referrals/:id/progress` | Assigned Professional | Updates referral follow-up progress notes. |

---

## 5. Messaging, Directory, Assistant & Admin

- `GET /api/messages/:caseId` & `POST /api/messages/:caseId` — Authorized case participants only (professionals only after accepting referral).
- `GET /api/directory/helplines`, `POST/PUT /api/directory/helplines` — Verified Indian helplines (admin-editable).
- `GET /api/directory/locations`, `GET/POST /api/directory/organizations`, `GET /api/directory/status`.
- `POST /api/assistant/categorize` — Optional AI-assisted category helper (strict Section 15 guardrails).
- `GET /api/admin/stats` (aggregate privacy-safe stats only), `GET/PATCH /api/admin/verifications`, `GET /api/admin/audit-logs`, `POST /api/complaints`, `GET/PATCH /api/admin/complaints`, `GET /api/notifications`.
