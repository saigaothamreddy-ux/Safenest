import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "../config/env.js";
import type {
  AbuseType,
  AppUser,
  AuditLogItem,
  CaseAttachment,
  CaseMessage,
  CaseStatus,
  CaseStatusHistory,
  ComplaintItem,
  CoordinatorNote,
  HandoffDossier,
  Helpline,
  NotificationItem,
  Organization,
  ProfessionalCategory,
  ProfessionalProfile,
  Referral,
  ReferralCheckinStatus,
  ReferralStatus,
  SafeContactMethod,
  ScenarioCode,
  SupportCase,
  SupportLocation,
  SupportNeed,
  SupportRequest,
  UrgencyLevel,
  UserRole,
  VerificationStatus,
  VictimProfile,
} from "./types.js";

export function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifySecret(plain: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(plain, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function parseJsonArray<T = string>(raw: unknown): T[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export class SafeNestStore {
  public db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolved =
      dbPath ||
      (env.NODE_ENV === "test"
        ? ":memory:"
        : path.resolve(process.cwd(), env.LOCAL_DB_PATH));
    if (resolved !== ":memory:") {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }
    this.db = new DatabaseSync(resolved);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.initSchema();
    this.seedInitialData();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        preferred_language TEXT NOT NULL DEFAULT 'en',
        is_active INTEGER NOT NULL DEFAULT 1,
        last_login_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_roles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        assigned_by TEXT,
        created_at TEXT NOT NULL,
        UNIQUE(user_id, role)
      );

      CREATE TABLE IF NOT EXISTS password_resets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS victim_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        district TEXT,
        state TEXT NOT NULL DEFAULT 'Karnataka',
        safe_contact_method TEXT NOT NULL DEFAULT 'in_app',
        safe_contact_value TEXT,
        safe_contact_time TEXT,
        allow_email_notifications INTEGER NOT NULL DEFAULT 0,
        allow_sms_notifications INTEGER NOT NULL DEFAULT 0,
        discreet_notification_text INTEGER NOT NULL DEFAULT 1,
        data_retention_days INTEGER NOT NULL DEFAULT 180,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS organizations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        org_type TEXT NOT NULL,
        registration_number TEXT,
        district TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'Karnataka',
        address TEXT,
        contact_phone TEXT,
        contact_email TEXT,
        website TEXT,
        services_json TEXT NOT NULL DEFAULT '[]',
        languages_json TEXT NOT NULL DEFAULT '["en","hi"]',
        is_verified INTEGER NOT NULL DEFAULT 0,
        is_synthetic_demo INTEGER NOT NULL DEFAULT 0,
        verified_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS professional_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
        full_name TEXT NOT NULL,
        category TEXT NOT NULL,
        qualifications TEXT NOT NULL,
        licence_number TEXT,
        organization_name TEXT,
        experience_years INTEGER NOT NULL DEFAULT 0,
        service_districts_json TEXT NOT NULL DEFAULT '[]',
        languages_json TEXT NOT NULL DEFAULT '["en"]',
        specializations_json TEXT NOT NULL DEFAULT '[]',
        availability_status TEXT NOT NULL DEFAULT 'available',
        availability_notes TEXT,
        contact_email TEXT NOT NULL,
        contact_phone TEXT,
        verification_status TEXT NOT NULL DEFAULT 'pending',
        is_synthetic_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS professional_verifications (
        id TEXT PRIMARY KEY,
        professional_id TEXT NOT NULL REFERENCES professional_profiles(id) ON DELETE CASCADE,
        submitted_credentials_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL,
        reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        review_notes TEXT,
        reviewed_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS support_requests (
        id TEXT PRIMARY KEY,
        reference_code TEXT NOT NULL UNIQUE,
        access_pin_hash TEXT,
        requester_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        is_anonymous INTEGER NOT NULL DEFAULT 0,
        is_third_party_report INTEGER NOT NULL DEFAULT 0,
        third_party_relationship TEXT,
        information_basis TEXT,
        abuse_types_json TEXT NOT NULL,
        support_needed_json TEXT NOT NULL,
        urgency TEXT NOT NULL,
        preferred_language TEXT NOT NULL DEFAULT 'en',
        district TEXT NOT NULL,
        safe_contact_method TEXT NOT NULL,
        safe_contact_value TEXT,
        safe_contact_time TEXT,
        safe_cover_phrase TEXT,
        description TEXT,
        ai_suggested_categories_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        request_id TEXT NOT NULL UNIQUE REFERENCES support_requests(id) ON DELETE CASCADE,
        case_reference TEXT NOT NULL UNIQUE,
        victim_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        assigned_coordinator_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        status TEXT NOT NULL DEFAULT 'submitted',
        urgency TEXT NOT NULL,
        primary_category TEXT NOT NULL,
        scenario_code TEXT NOT NULL DEFAULT 'G',
        restricted_safeguarding INTEGER NOT NULL DEFAULT 0,
        external_responder_partner TEXT,
        external_responder_accepted INTEGER NOT NULL DEFAULT 0,
        external_responder_recorded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        external_responder_recorded_at TEXT,
        overdue_escalated_at TEXT,
        victim_confirmed_continuation INTEGER,
        closed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS case_assignments (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        coordinator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        active INTEGER NOT NULL DEFAULT 1,
        assigned_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS case_status_history (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        from_status TEXT,
        to_status TEXT NOT NULL,
        changed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        reason TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS coordinator_notes (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        note TEXT NOT NULL,
        is_safeguarding_alert INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS referrals (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        professional_id TEXT NOT NULL REFERENCES professional_profiles(id) ON DELETE CASCADE,
        referred_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        match_score INTEGER NOT NULL DEFAULT 0,
        match_reasons_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'pending',
        care_role TEXT,
        coordinator_brief TEXT,
        handoff_dossier_json TEXT,
        identity_revealed INTEGER NOT NULL DEFAULT 0,
        identity_revealed_at TEXT,
        checkin_status TEXT,
        checkin_note TEXT,
        checkin_at TEXT,
        professional_response_note TEXT,
        progress_notes TEXT,
        response_due_at TEXT NOT NULL,
        responded_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        sender_role TEXT NOT NULL,
        body TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS consent_records (
        id TEXT PRIMARY KEY,
        request_id TEXT NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        consent_version TEXT NOT NULL DEFAULT '1.0',
        data_collection_accepted INTEGER NOT NULL,
        confidentiality_limits_acknowledged INTEGER NOT NULL,
        safe_contact_authorized INTEGER NOT NULL,
        withdrawn_at TEXT,
        withdrawal_reason TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS helplines (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        number TEXT NOT NULL,
        category TEXT NOT NULL,
        service_description TEXT NOT NULL,
        operating_hours TEXT NOT NULL,
        applicable_location TEXT NOT NULL,
        official_website TEXT,
        official_source TEXT NOT NULL,
        last_verified_date TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        updated_by TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS support_locations (
        id TEXT PRIMARY KEY,
        organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
        name TEXT NOT NULL,
        location_type TEXT NOT NULL,
        district TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'Karnataka',
        address TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        phone TEXT,
        operating_hours TEXT,
        languages_json TEXT NOT NULL DEFAULT '["en","hi"]',
        is_verified INTEGER NOT NULL DEFAULT 1,
        is_synthetic_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        case_id TEXT REFERENCES cases(id) ON DELETE CASCADE,
        channel TEXT NOT NULL DEFAULT 'in_app',
        title TEXT NOT NULL,
        discreet_message TEXT NOT NULL,
        delivery_status TEXT NOT NULL DEFAULT 'delivered',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS complaints (
        id TEXT PRIMARY KEY,
        submitted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        case_reference TEXT,
        complaint_type TEXT NOT NULL,
        subject TEXT NOT NULL,
        details TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        admin_resolution TEXT,
        resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        resource_id TEXT,
        metadata_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS case_attachments (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        storage_path TEXT NOT NULL,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        file_size_bytes INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    // Backwards-compatible column migrations for existing local SQLite databases
    const ensureColumn = (table: string, column: string, definition: string) => {
      const cols = this.db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === column)) {
        this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    };
    ensureColumn("support_requests", "safe_cover_phrase", "TEXT");
    ensureColumn("referrals", "care_role", "TEXT");
    ensureColumn("referrals", "handoff_dossier_json", "TEXT");
    ensureColumn("referrals", "identity_revealed", "INTEGER NOT NULL DEFAULT 0");
    ensureColumn("referrals", "identity_revealed_at", "TEXT");
    ensureColumn("referrals", "checkin_status", "TEXT");
    ensureColumn("referrals", "checkin_note", "TEXT");
    ensureColumn("referrals", "checkin_at", "TEXT");
  }

  private seedInitialData(): void {
    const countRow = this.db.prepare("SELECT COUNT(*) as cnt FROM helplines").get() as { cnt: number };
    if (countRow.cnt > 0) return;

    const now = new Date().toISOString();

    // Verified Indian emergency & support helplines
    const helplines = [
      {
        name: "Emergency Response Support System (ERSS)",
        number: "112",
        category: "emergency",
        service_description: "Single pan-India emergency response number for police, fire, ambulance, and immediate physical danger.",
        operating_hours: "24x7",
        applicable_location: "All India (State & UT ERSS Centres)",
        official_website: "https://112.gov.in/",
        official_source: "Ministry of Home Affairs, Government of India",
        last_verified_date: "2026-12-01",
      },
      {
        name: "Women Helpline (Universalization of Women Helpline)",
        number: "181",
        category: "women",
        service_description: "24-hour toll-free helpline for women facing violence or distress, linked with Sakhi One Stop Centres.",
        operating_hours: "24x7 (State availability may vary)",
        applicable_location: "All India (State WCD Departments)",
        official_website: "https://wcd.nic.in/",
        official_source: "Ministry of Women and Child Development, Government of India",
        last_verified_date: "2026-12-01",
      },
      {
        name: "Child Helpline (Mission Vatsalya / Childline)",
        number: "1098",
        category: "child",
        service_description: "Emergency toll-free outreach for children needing care, protection, rescue, or statutory safeguarding.",
        operating_hours: "24x7",
        applicable_location: "All India",
        official_website: "https://wcd.nic.in/",
        official_source: "Ministry of Women and Child Development, Government of India",
        last_verified_date: "2026-12-01",
      },
      {
        name: "National Cybercrime Reporting Helpline",
        number: "1930",
        category: "cybercrime",
        service_description: "Reporting financial cyber fraud, online harassment, impersonation, image-based abuse, and tech-facilitated abuse.",
        operating_hours: "24x7",
        applicable_location: "All India",
        official_website: "https://cybercrime.gov.in/",
        official_source: "Indian Cyber Crime Coordination Centre (I4C), MHA",
        last_verified_date: "2026-12-01",
      },
      {
        name: "NALSA National Legal Aid Helpline",
        number: "15100",
        category: "legal_aid",
        service_description: "Free legal aid, advice, and court representation for women, children, senior citizens, and eligible applicants.",
        operating_hours: "24x7",
        applicable_location: "All India (NALSA & State Legal Services Authorities)",
        official_website: "https://nalsa.gov.in/",
        official_source: "National Legal Services Authority (NALSA), India",
        last_verified_date: "2026-12-01",
      },
      {
        name: "Elder Line — National Senior Citizen Helpline",
        number: "14567",
        category: "elder",
        service_description: "Free guidance, emotional support, rescue coordination, and legal/medical info for older adults facing neglect or abuse.",
        operating_hours: "8:00 AM – 8:00 PM (All Days)",
        applicable_location: "All India",
        official_website: "https://socialjustice.gov.in/",
        official_source: "Ministry of Social Justice and Empowerment, Government of India",
        last_verified_date: "2026-12-01",
      },
      {
        name: "Tele-MANAS Mental Health Helpline",
        number: "14416",
        category: "mental_health",
        service_description: "Free 24x7 confidential mental health counselling and psychosocial support in Indian regional languages.",
        operating_hours: "24x7",
        applicable_location: "All India",
        official_website: "https://telemanas.mohfw.gov.in/",
        official_source: "Ministry of Health and Family Welfare, Government of India",
        last_verified_date: "2026-12-01",
      },
    ];

    const insHelpline = this.db.prepare(`
      INSERT INTO helplines (id, name, number, category, service_description, operating_hours, applicable_location, official_website, official_source, last_verified_date, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const h of helplines) {
      insHelpline.run(
        crypto.randomUUID(),
        h.name,
        h.number,
        h.category,
        h.service_description,
        h.operating_hours,
        h.applicable_location,
        h.official_website,
        h.official_source,
        h.last_verified_date,
        now,
        now
      );
    }

    // Seed verified statutory & synthetic demo organizations
    const orgOscId = crypto.randomUUID();
    const orgKslsaId = crypto.randomUUID();
    const orgNimhansId = crypto.randomUUID();
    const orgDemoNgoId = crypto.randomUUID();
    const orgDemoShelterId = crypto.randomUUID();

    const insOrg = this.db.prepare(`
      INSERT INTO organizations (id, name, org_type, registration_number, district, state, address, contact_phone, contact_email, website, services_json, languages_json, is_verified, is_synthetic_demo, verified_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    `);
    const orgs = [
      [orgOscId, "Sakhi One Stop Centre — Bengaluru Urban", "shelter", "GOV-WCD-KA-OSC-01", "Bengaluru Urban", "Karnataka", "KC General Hospital Campus, Malleswaram, Bengaluru 560003", "181", "osc.bengaluru@example.gov.in", "https://wcd.nic.in/", ["temporary_shelter", "medical_aid", "legal_counselling", "psychosocial_support"], ["en", "hi"], 0],
      [orgKslsaId, "Karnataka State Legal Services Authority (KSLSA)", "legal_aid", "STATUTORY-LSA-KA", "Bengaluru Urban", "Karnataka", "Nyaya Degula, H. Siddaiah Road, Bengaluru 560027", "15100", "kslsa@example.gov.in", "https://kslsa.kar.nic.in/", ["legal_aid", "protection_orders", "maintenance_guidance"], ["en", "hi"], 0],
      [orgNimhansId, "NIMHANS Psychosocial & Trauma Support Unit", "hospital", "GOV-INST-NIMHANS", "Bengaluru Urban", "Karnataka", "Hosur Road, Lakkasandra, Bengaluru 560029", "14416", "care@example.nimhans.ac.in", "https://nimhans.ac.in/", ["counselling", "medical_assessment", "trauma_care"], ["en", "hi"], 0],
      [orgDemoNgoId, "Asha Kiran Family Support Collective (Synthetic Demo)", "ngo", "SYNTH-NGO-KA-001", "Bengaluru Urban", "Karnataka", "Yelahanka New Town, Bengaluru 560064", "181", "demo-ngo@safenest.local", "https://safenest.local/demo-ngo", ["social_worker", "counselling", "safety_planning", "financial_literacy"], ["en", "hi"], 1],
      [orgDemoShelterId, "Suraksha Nivas Transit Support Desk (Synthetic Demo)", "shelter", "SYNTH-SHL-KA-002", "Mysuru", "Karnataka", "Vijayanagar Intake Desk, Mysuru 570017 (Shelter address confidential)", "181", "demo-shelter@safenest.local", "https://safenest.local/demo-shelter", ["shelter", "social_worker", "legal_referral"], ["en", "hi"], 1],
    ] as const;

    for (const o of orgs) {
      insOrg.run(o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8], o[9], JSON.stringify(o[10]), JSON.stringify(o[11]), o[12], now, now, now);
    }

    // Seed verified support locations for Leaflet map
    const insLoc = this.db.prepare(`
      INSERT INTO support_locations (id, organization_id, name, location_type, district, state, address, latitude, longitude, phone, operating_hours, languages_json, is_verified, is_synthetic_demo, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    const locs = [
      [orgOscId, "Sakhi One Stop Centre — Bengaluru Urban", "one_stop_centre", "Bengaluru Urban", "Karnataka", "KC General Hospital Campus, Malleswaram, Bengaluru 560003", 12.9982, 77.5687, "181", "24x7", ["en", "hi"], 0],
      [orgKslsaId, "Karnataka State Legal Services Authority (KSLSA)", "legal_aid", "Bengaluru Urban", "Karnataka", "Nyaya Degula, H. Siddaiah Road, Bengaluru 560027", 12.9592, 77.5896, "15100", "Mon–Sat 10:00 AM – 5:30 PM", ["en", "hi"], 0],
      [orgNimhansId, "NIMHANS Trauma & Mental Health Care", "hospital", "Bengaluru Urban", "Karnataka", "Hosur Road, Lakkasandra, Bengaluru 560029", 12.9406, 77.5969, "14416", "24x7 Emergency & OPD", ["en", "hi"], 0],
      [orgDemoNgoId, "Asha Kiran Family Support Collective (Synthetic Demo)", "ngo", "Bengaluru Urban", "Karnataka", "Yelahanka New Town, Bengaluru 560064", 13.1007, 77.5963, "181", "Mon–Sat 9:00 AM – 7:00 PM", ["en", "hi"], 1],
      [orgDemoShelterId, "Suraksha Nivas Transit Support Desk (Synthetic Demo)", "shelter", "Mysuru", "Karnataka", "Vijayanagar Intake Desk, Mysuru 570017 (Shelter confidential)", 12.3266, 76.6184, "181", "24x7 Intake Line", ["en", "hi"], 1],
      [null, "Delhi State Legal Services Authority (DSLSA)", "legal_aid", "New Delhi", "Delhi", "Patiala House Courts Complex, New Delhi 110001", 28.6152, 77.2345, "15100", "Mon–Sat 10:00 AM – 5:00 PM", ["en", "hi"], 0],
    ] as const;

    for (const l of locs) {
      insLoc.run(crypto.randomUUID(), l[0], l[1], l[2], l[3], l[4], l[5], l[6], l[7], l[8], l[9], JSON.stringify(l[10]), l[11], now, now);
    }

    // Seed clearly-marked synthetic test accounts in dev/test environments only
    if (env.NODE_ENV !== "production") {
      const seedUser = (email: string, password: string, name: string, roles: UserRole[], lang: "en" | "hi" = "en") => {
        const uid = crypto.randomUUID();
        this.db.prepare(`
          INSERT INTO users (id, email, password_hash, display_name, preferred_language, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 1, ?, ?)
        `).run(uid, email.toLowerCase(), hashSecret(password), name, lang, now, now);
        for (const role of roles) {
          this.db.prepare(`
            INSERT INTO user_roles (id, user_id, role, created_at) VALUES (?, ?, ?, ?)
          `).run(crypto.randomUUID(), uid, role, now);
        }
        return uid;
      };

      const victimId = seedUser("victim@demo.safenest.local", "SafeNest@123", "Aarti (Synthetic Test User)", ["victim"], "en");
      const victim2Id = seedUser("victim2@demo.safenest.local", "SafeNest@123", "Meera (Synthetic Test User 2)", ["victim"], "hi");
      const coordId = seedUser("coordinator@demo.safenest.local", "SafeNest@123", "Kavitha Rao (Support Coordinator)", ["coordinator"], "en");
      const lawyerUserId = seedUser("lawyer@demo.safenest.local", "SafeNest@123", "Adv. Rohan Verma (Synthetic Demo)", ["professional"], "en");
      const counsellorUserId = seedUser("counsellor@demo.safenest.local", "SafeNest@123", "Dr. Nisha Menon (Synthetic Demo)", ["professional"], "hi");
      const doctorUserId = seedUser("doctor@demo.safenest.local", "SafeNest@123", "Dr. Aravind Shetty (Synthetic Demo)", ["professional"], "en");
      const swUserId = seedUser("socialworker@demo.safenest.local", "SafeNest@123", "Sunita Kulkarni (Synthetic Demo)", ["professional"], "hi");
      const adminId = seedUser("admin@demo.safenest.local", "SafeNest@123", "System Supervisor (Admin)", ["admin"], "en");
      seedUser("emergency@demo.safenest.local", "SafeNest@123", "Emergency Support Admin", ["emergency_admin"], "en");

      // Victim profiles
      this.db.prepare(`
        INSERT INTO victim_profiles (id, user_id, district, state, safe_contact_method, safe_contact_time, allow_email_notifications, allow_sms_notifications, discreet_notification_text, data_retention_days, created_at, updated_at)
        VALUES (?, ?, 'Bengaluru Urban', 'Karnataka', 'in_app', 'Weekdays 11:00 AM – 3:00 PM', 0, 0, 1, 180, ?, ?)
      `).run(crypto.randomUUID(), victimId, now, now);
      this.db.prepare(`
        INSERT INTO victim_profiles (id, user_id, district, state, safe_contact_method, safe_contact_time, allow_email_notifications, allow_sms_notifications, discreet_notification_text, data_retention_days, created_at, updated_at)
        VALUES (?, ?, 'Mysuru', 'Karnataka', 'in_app', 'Mornings 10:00 AM – 1:00 PM', 0, 0, 1, 180, ?, ?)
      `).run(crypto.randomUUID(), victim2Id, now, now);

      // Synthetic demo professional profiles (explicitly marked is_synthetic_demo = 1)
      const insProf = this.db.prepare(`
        INSERT INTO professional_profiles (
          id, user_id, organization_id, full_name, category, qualifications, licence_number,
          organization_name, experience_years, service_districts_json, languages_json,
          specializations_json, availability_status, availability_notes, contact_email,
          contact_phone, verification_status, is_synthetic_demo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `);

      const lawyerProfId = crypto.randomUUID();
      const counsellorProfId = crypto.randomUUID();
      const doctorProfId = crypto.randomUUID();
      const swProfId = crypto.randomUUID();

      insProf.run(
        lawyerProfId, lawyerUserId, orgKslsaId, "Adv. Rohan Verma (Synthetic Demo)", "lawyer",
        "LL.B., Family Law & PWDVA Legal Aid Panel", "SYNTH-BAR-KA-2016",
        "Karnataka Legal Aid Panel (Demo)", 9,
        JSON.stringify(["Bengaluru Urban", "Mysuru", "All India"]),
        JSON.stringify(["en", "hi"]),
        JSON.stringify(["financial_abuse", "physical_violence", "technology_facilitated_abuse", "elder_abuse_or_neglect"]),
        "available", "Mon–Sat 10 AM – 6 PM", "lawyer@demo.safenest.local", null, "verified", now, now
      );
      insProf.run(
        counsellorProfId, counsellorUserId, orgDemoNgoId, "Dr. Nisha Menon (Synthetic Demo)", "counsellor",
        "M.Phil Clinical Psychology, Trauma-Informed Care", "SYNTH-RCI-2018",
        "Asha Kiran Family Support Collective (Demo)", 7,
        JSON.stringify(["Bengaluru Urban", "New Delhi", "All India"]),
        JSON.stringify(["en", "hi"]),
        JSON.stringify(["emotional_abuse", "psychological_abuse", "sexual_abuse", "child_abuse"]),
        "available", "Daily 9 AM – 7 PM (Video/In-app)", "counsellor@demo.safenest.local", null, "verified", now, now
      );
      insProf.run(
        doctorProfId, doctorUserId, orgNimhansId, "Dr. Aravind Shetty (Synthetic Demo)", "doctor",
        "MBBS, MD Community Medicine & Medico-Legal Care", "SYNTH-KMC-2014",
        "Public Trauma & Medical Desk (Demo)", 11,
        JSON.stringify(["Bengaluru Urban", "Mysuru"]),
        JSON.stringify(["en"]),
        JSON.stringify(["physical_violence", "sexual_abuse", "elder_abuse_or_neglect", "child_abuse"]),
        "available", "Mon–Sat 9 AM – 5 PM", "doctor@demo.safenest.local", null, "verified", now, now
      );
      insProf.run(
        swProfId, swUserId, orgDemoShelterId, "Sunita Kulkarni (Synthetic Demo)", "social_worker",
        "MSW — Family Welfare, Child Safeguarding & Shelter Intake", "SYNTH-MSW-2017",
        "Suraksha Nivas Transit Support Desk (Demo)", 8,
        JSON.stringify(["Bengaluru Urban", "Mysuru", "All India"]),
        JSON.stringify(["en", "hi"]),
        JSON.stringify(["financial_abuse", "child_abuse", "elder_abuse_or_neglect", "physical_violence", "emotional_abuse"]),
        "available", "24x7 Coordinated Intake", "socialworker@demo.safenest.local", null, "verified", now, now
      );

      // Seed 1 synthetic active case (Financial Abuse — Scenario C) so dashboards show real DB data immediately
      const reqId = crypto.randomUUID();
      const caseId = crypto.randomUUID();
      const refCode = "SN-2026-1001";
      this.db.prepare(`
        INSERT INTO support_requests (
          id, reference_code, access_pin_hash, requester_user_id, is_anonymous, is_third_party_report,
          abuse_types_json, support_needed_json, urgency, preferred_language, district,
          safe_contact_method, safe_contact_time, safe_cover_phrase, description, ai_suggested_categories_json, created_at
        ) VALUES (?, ?, ?, ?, 0, 0, ?, ?, 'urgent', 'en', 'Bengaluru Urban', 'in_app', 'Weekdays 11 AM – 3 PM', 'Calling about tailoring order', ?, ?, ?)
      `).run(
        reqId, refCode, hashSecret("4829"), victimId,
        JSON.stringify(["financial_abuse", "emotional_abuse"]),
        JSON.stringify(["legal_advice", "counselling"]),
        "Synthetic test case: Restricted access to personal bank account and salary; seeking legal-aid guidance and confidential counselling.",
        JSON.stringify(["legal_advice", "counselling"]),
        now
      );
      this.db.prepare(`
        INSERT INTO consent_records (id, request_id, user_id, consent_version, data_collection_accepted, confidentiality_limits_acknowledged, safe_contact_authorized, created_at)
        VALUES (?, ?, ?, '1.0', 1, 1, 1, ?)
      `).run(crypto.randomUUID(), reqId, victimId, now);
      this.db.prepare(`
        INSERT INTO cases (
          id, request_id, case_reference, victim_user_id, assigned_coordinator_id, status,
          urgency, primary_category, scenario_code, restricted_safeguarding, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'awaiting_professional_acceptance', 'urgent', 'financial_and_legal_aid', 'C', 0, ?, ?)
      `).run(caseId, reqId, refCode, victimId, coordId, now, now);
      this.db.prepare(`
        INSERT INTO case_assignments (id, case_id, coordinator_id, assigned_by, active, assigned_at)
        VALUES (?, ?, ?, ?, 1, ?)
      `).run(crypto.randomUUID(), caseId, coordId, adminId, now);
      this.db.prepare(`
        INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
        VALUES (?, ?, NULL, 'submitted', ?, 'Initial support request submitted', ?)
      `).run(crypto.randomUUID(), caseId, victimId, now);
      this.db.prepare(`
        INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
        VALUES (?, ?, 'submitted', 'awaiting_professional_acceptance', ?, 'Coordinator reviewed and sent verified legal-aid referral', ?)
      `).run(crypto.randomUUID(), caseId, coordId, now);
      this.db.prepare(`
        INSERT INTO referrals (
          id, case_id, professional_id, referred_by, match_score, match_reasons_json,
          status, care_role, coordinator_brief, handoff_dossier_json, identity_revealed, response_due_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 92, ?, 'pending', 'lawyer', ?, ?, 0, ?, ?, ?)
      `).run(
        crypto.randomUUID(), caseId, lawyerProfId, coordId,
        JSON.stringify(["Primary category match (lawyer)", "Specialized in financial abuse", "Serves Bengaluru Urban", "Speaks English"]),
        "Synthetic case referral: Help seeker requests confidential PWDVA and financial-rights legal guidance via in-app messaging only.",
        JSON.stringify({
          summary: "Help seeker experiencing restricted access to personal bank account and salary; seeking confidential PWDVA protection & financial-rights guidance.",
          key_safety_notes: "Use in-app messaging first. If phone contact is later approved, use cover phrase during weekdays 11 AM – 3 PM.",
          share_description: true,
          share_safe_window: true,
          share_cover_phrase: true,
        }),
        new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
        now, now
      );
      this.db.prepare(`
        INSERT INTO messages (id, case_id, sender_id, sender_role, body, is_read, created_at)
        VALUES (?, ?, ?, 'coordinator', 'Hello, your support request has been received by a human coordinator. We have sent a confidential referral to a verified legal-aid lawyer and will update you once they accept.', 0, ?)
      `).run(crypto.randomUUID(), caseId, coordId, now);
    }
  }

  // -------------------- USER & AUTH METHODS --------------------

  getUserRoles(userId: string): UserRole[] {
    const rows = this.db
      .prepare("SELECT role FROM user_roles WHERE user_id = ?")
      .all(userId) as Array<{ role: UserRole }>;
    return rows.map((r) => r.role);
  }

  getUserById(userId: string): AppUser | null {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      display_name: String(row.display_name),
      preferred_language: (row.preferred_language === "hi" ? "hi" : "en"),
      roles: this.getUserRoles(String(row.id)),
      is_active: Boolean(row.is_active),
      last_login_at: row.last_login_at ? String(row.last_login_at) : null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  authenticateUser(email: string, password: string): AppUser | null {
    const row = this.db
      .prepare("SELECT * FROM users WHERE email = ? AND is_active = 1")
      .get(email.trim().toLowerCase()) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (!verifySecret(password, String(row.password_hash))) return null;
    const now = new Date().toISOString();
    this.db.prepare("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?").run(now, now, String(row.id));
    return this.getUserById(String(row.id));
  }

  createUser(input: {
    email: string;
    password: string;
    display_name: string;
    role: UserRole;
    preferred_language?: "en" | "hi";
  }): AppUser {
    const email = input.email.trim().toLowerCase();
    const existing = this.db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      throw new Error("EMAIL_EXISTS");
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO users (id, email, password_hash, display_name, preferred_language, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?)
    `).run(id, email, hashSecret(input.password), input.display_name.trim(), input.preferred_language || "en", now, now);

    this.db.prepare("INSERT INTO user_roles (id, user_id, role, created_at) VALUES (?, ?, ?, ?)").run(
      crypto.randomUUID(),
      id,
      input.role,
      now
    );

    if (input.role === "victim") {
      this.db.prepare(`
        INSERT INTO victim_profiles (id, user_id, safe_contact_method, created_at, updated_at)
        VALUES (?, ?, 'in_app', ?, ?)
      `).run(crypto.randomUUID(), id, now, now);
    }

    return this.getUserById(id)!;
  }

  createPasswordResetToken(email: string): { token: string; userId: string } | null {
    const row = this.db
      .prepare("SELECT id FROM users WHERE email = ? AND is_active = 1")
      .get(email.trim().toLowerCase()) as { id: string } | undefined;
    if (!row) return null;
    const token = crypto.randomBytes(24).toString("hex");
    const now = new Date().toISOString();
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    this.db.prepare(`
      INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), row.id, hashSecret(token), expires, now);
    return { token, userId: row.id };
  }

  consumePasswordResetToken(email: string, token: string, newPassword: string): boolean {
    const user = this.db
      .prepare("SELECT id FROM users WHERE email = ? AND is_active = 1")
      .get(email.trim().toLowerCase()) as { id: string } | undefined;
    if (!user) return false;
    const resets = this.db
      .prepare("SELECT * FROM password_resets WHERE user_id = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 5")
      .all(user.id) as Array<Record<string, unknown>>;
    const now = new Date();
    for (const r of resets) {
      if (new Date(String(r.expires_at)) < now) continue;
      if (verifySecret(token, String(r.token_hash))) {
        const iso = now.toISOString();
        this.db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hashSecret(newPassword), iso, user.id);
        this.db.prepare("UPDATE password_resets SET used_at = ? WHERE id = ?").run(iso, String(r.id));
        return true;
      }
    }
    return false;
  }

  listUsers(): AppUser[] {
    const rows = this.db.prepare("SELECT id FROM users ORDER BY created_at DESC").all() as Array<{ id: string }>;
    return rows.map((r) => this.getUserById(r.id)!).filter(Boolean);
  }

  listCoordinators(): AppUser[] {
    const rows = this.db
      .prepare("SELECT DISTINCT user_id FROM user_roles WHERE role = 'coordinator'")
      .all() as Array<{ user_id: string }>;
    return rows.map((r) => this.getUserById(r.user_id)!).filter(Boolean);
  }

  // -------------------- VICTIM PROFILE --------------------

  getVictimProfile(userId: string): VictimProfile | null {
    const row = this.db.prepare("SELECT * FROM victim_profiles WHERE user_id = ?").get(userId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      user_id: String(row.user_id),
      district: row.district ? String(row.district) : null,
      state: String(row.state),
      safe_contact_method: row.safe_contact_method as SafeContactMethod,
      safe_contact_value: row.safe_contact_value ? String(row.safe_contact_value) : null,
      safe_contact_time: row.safe_contact_time ? String(row.safe_contact_time) : null,
      allow_email_notifications: Boolean(row.allow_email_notifications),
      allow_sms_notifications: Boolean(row.allow_sms_notifications),
      discreet_notification_text: Boolean(row.discreet_notification_text),
      data_retention_days: Number(row.data_retention_days),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  upsertVictimProfile(userId: string, patch: Partial<VictimProfile>): VictimProfile {
    const existing = this.getVictimProfile(userId);
    const now = new Date().toISOString();
    if (!existing) {
      this.db.prepare(`
        INSERT INTO victim_profiles (id, user_id, district, state, safe_contact_method, safe_contact_value, safe_contact_time, allow_email_notifications, allow_sms_notifications, discreet_notification_text, data_retention_days, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        userId,
        patch.district ?? null,
        patch.state ?? "Karnataka",
        patch.safe_contact_method ?? "in_app",
        patch.safe_contact_value ?? null,
        patch.safe_contact_time ?? null,
        patch.allow_email_notifications ? 1 : 0,
        patch.allow_sms_notifications ? 1 : 0,
        patch.discreet_notification_text === false ? 0 : 1,
        patch.data_retention_days ?? 180,
        now,
        now
      );
    } else {
      this.db.prepare(`
        UPDATE victim_profiles
        SET district = ?, state = ?, safe_contact_method = ?, safe_contact_value = ?, safe_contact_time = ?,
            allow_email_notifications = ?, allow_sms_notifications = ?, discreet_notification_text = ?,
            data_retention_days = ?, updated_at = ?
        WHERE user_id = ?
      `).run(
        patch.district !== undefined ? patch.district : existing.district,
        patch.state ?? existing.state,
        patch.safe_contact_method ?? existing.safe_contact_method,
        patch.safe_contact_value !== undefined ? patch.safe_contact_value : existing.safe_contact_value,
        patch.safe_contact_time !== undefined ? patch.safe_contact_time : existing.safe_contact_time,
        (patch.allow_email_notifications ?? existing.allow_email_notifications) ? 1 : 0,
        (patch.allow_sms_notifications ?? existing.allow_sms_notifications) ? 1 : 0,
        (patch.discreet_notification_text ?? existing.discreet_notification_text) ? 1 : 0,
        patch.data_retention_days ?? existing.data_retention_days,
        now,
        userId
      );
    }
    return this.getVictimProfile(userId)!;
  }

  // -------------------- PROFESSIONALS & VERIFICATION --------------------

  private mapProfessional(row: Record<string, unknown>): ProfessionalProfile {
    return {
      id: String(row.id),
      user_id: String(row.user_id),
      organization_id: row.organization_id ? String(row.organization_id) : null,
      full_name: String(row.full_name),
      category: row.category as ProfessionalCategory,
      qualifications: String(row.qualifications),
      licence_number: row.licence_number ? String(row.licence_number) : null,
      organization_name: row.organization_name ? String(row.organization_name) : null,
      experience_years: Number(row.experience_years),
      service_districts: parseJsonArray<string>(row.service_districts_json),
      languages: parseJsonArray<string>(row.languages_json),
      specializations: parseJsonArray<string>(row.specializations_json),
      availability_status: row.availability_status as "available" | "limited" | "unavailable",
      availability_notes: row.availability_notes ? String(row.availability_notes) : null,
      contact_email: String(row.contact_email),
      contact_phone: row.contact_phone ? String(row.contact_phone) : null,
      verification_status: row.verification_status as VerificationStatus,
      is_synthetic_demo: Boolean(row.is_synthetic_demo),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  listProfessionals(filters?: {
    onlyVerified?: boolean;
    category?: string;
    district?: string;
    language?: string;
    availability?: string;
    status?: string;
  }): ProfessionalProfile[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];
    if (filters?.onlyVerified) {
      clauses.push("verification_status = 'verified'");
    } else if (filters?.status) {
      clauses.push("verification_status = ?");
      params.push(filters.status);
    }
    if (filters?.category) {
      clauses.push("category = ?");
      params.push(filters.category);
    }
    if (filters?.availability) {
      clauses.push("availability_status = ?");
      params.push(filters.availability);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`SELECT * FROM professional_profiles ${where} ORDER BY created_at DESC`)
      .all(...params) as Array<Record<string, unknown>>;
    let list = rows.map((r) => this.mapProfessional(r));
    if (filters?.district) {
      const d = filters.district.toLowerCase();
      list = list.filter((p) =>
        p.service_districts.some(
          (sd) => sd.toLowerCase().includes(d) || sd.toLowerCase() === "all india"
        )
      );
    }
    if (filters?.language) {
      const l = filters.language.toLowerCase();
      list = list.filter((p) => p.languages.map((x) => x.toLowerCase()).includes(l));
    }
    return list;
  }

  getProfessionalById(id: string): ProfessionalProfile | null {
    const row = this.db.prepare("SELECT * FROM professional_profiles WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    return row ? this.mapProfessional(row) : null;
  }

  getProfessionalByUserId(userId: string): ProfessionalProfile | null {
    const row = this.db.prepare("SELECT * FROM professional_profiles WHERE user_id = ?").get(userId) as Record<string, unknown> | undefined;
    return row ? this.mapProfessional(row) : null;
  }

  registerProfessional(
    userId: string,
    input: {
      full_name: string;
      category: ProfessionalCategory;
      qualifications: string;
      licence_number?: string;
      organization_name?: string;
      experience_years: number;
      service_districts: string[];
      languages: string[];
      specializations: string[];
      availability_notes?: string;
      contact_email: string;
      contact_phone?: string;
    }
  ): ProfessionalProfile {
    const existing = this.getProfessionalByUserId(userId);
    const now = new Date().toISOString();
    if (existing) {
      throw new Error("PROFESSIONAL_PROFILE_EXISTS");
    }
    const id = crypto.randomUUID();
    this.db.prepare(`
      INSERT INTO professional_profiles (
        id, user_id, full_name, category, qualifications, licence_number, organization_name,
        experience_years, service_districts_json, languages_json, specializations_json,
        availability_status, availability_notes, contact_email, contact_phone,
        verification_status, is_synthetic_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?, ?, 'pending', 0, ?, ?)
    `).run(
      id,
      userId,
      input.full_name,
      input.category,
      input.qualifications,
      input.licence_number ?? null,
      input.organization_name ?? null,
      input.experience_years,
      JSON.stringify(input.service_districts),
      JSON.stringify(input.languages),
      JSON.stringify(input.specializations),
      input.availability_notes ?? null,
      input.contact_email,
      input.contact_phone ?? null,
      now,
      now
    );

    this.db.prepare(`
      INSERT INTO professional_verifications (id, professional_id, submitted_credentials_json, status, created_at)
      VALUES (?, ?, ?, 'pending', ?)
    `).run(
      crypto.randomUUID(),
      id,
      JSON.stringify({
        qualifications: input.qualifications,
        licence_number: input.licence_number ?? null,
        organization_name: input.organization_name ?? null,
      }),
      now
    );

    return this.getProfessionalById(id)!;
  }

  updateProfessionalAvailability(
    userId: string,
    availability_status: "available" | "limited" | "unavailable",
    availability_notes?: string
  ): ProfessionalProfile | null {
    const prof = this.getProfessionalByUserId(userId);
    if (!prof) return null;
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE professional_profiles SET availability_status = ?, availability_notes = ?, updated_at = ?
      WHERE id = ?
    `).run(availability_status, availability_notes ?? prof.availability_notes, now, prof.id);
    return this.getProfessionalById(prof.id);
  }

  verifyProfessional(
    professionalId: string,
    adminId: string,
    status: VerificationStatus,
    reviewNotes: string
  ): ProfessionalProfile | null {
    const prof = this.getProfessionalById(professionalId);
    if (!prof) return null;
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE professional_profiles SET verification_status = ?, updated_at = ? WHERE id = ?
    `).run(status, now, professionalId);
    this.db.prepare(`
      INSERT INTO professional_verifications (id, professional_id, submitted_credentials_json, status, reviewed_by, review_notes, reviewed_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      professionalId,
      JSON.stringify({ licence_number: prof.licence_number, qualifications: prof.qualifications }),
      status,
      adminId,
      reviewNotes,
      now,
      now
    );
    return this.getProfessionalById(professionalId);
  }

  // -------------------- SUPPORT REQUESTS & CASES --------------------

  private mapRequest(row: Record<string, unknown>): SupportRequest {
    return {
      id: String(row.id),
      reference_code: String(row.reference_code),
      requester_user_id: row.requester_user_id ? String(row.requester_user_id) : null,
      is_anonymous: Boolean(row.is_anonymous),
      is_third_party_report: Boolean(row.is_third_party_report),
      third_party_relationship: row.third_party_relationship ? String(row.third_party_relationship) : null,
      information_basis: row.information_basis ? (row.information_basis as "firsthand" | "suspected") : null,
      abuse_types: parseJsonArray<AbuseType>(row.abuse_types_json),
      support_needed: parseJsonArray<SupportNeed>(row.support_needed_json),
      urgency: row.urgency as UrgencyLevel,
      preferred_language: row.preferred_language === "hi" ? "hi" : "en",
      district: String(row.district),
      safe_contact_method: row.safe_contact_method as SafeContactMethod,
      safe_contact_value: row.safe_contact_value ? String(row.safe_contact_value) : null,
      safe_contact_time: row.safe_contact_time ? String(row.safe_contact_time) : null,
      safe_cover_phrase: row.safe_cover_phrase ? String(row.safe_cover_phrase) : null,
      description: row.description ? String(row.description) : null,
      ai_suggested_categories: parseJsonArray<string>(row.ai_suggested_categories_json),
      created_at: String(row.created_at),
    };
  }

  private mapCase(row: Record<string, unknown>): SupportCase {
    const reqRow = this.db
      .prepare("SELECT * FROM support_requests WHERE id = ?")
      .get(String(row.request_id)) as Record<string, unknown> | undefined;
    const coord = row.assigned_coordinator_id
      ? this.getUserById(String(row.assigned_coordinator_id))
      : null;
    return {
      id: String(row.id),
      request_id: String(row.request_id),
      case_reference: String(row.case_reference),
      victim_user_id: row.victim_user_id ? String(row.victim_user_id) : null,
      assigned_coordinator_id: row.assigned_coordinator_id ? String(row.assigned_coordinator_id) : null,
      assigned_coordinator_name: coord?.display_name ?? null,
      status: row.status as CaseStatus,
      urgency: row.urgency as UrgencyLevel,
      primary_category: String(row.primary_category),
      scenario_code: row.scenario_code as ScenarioCode,
      restricted_safeguarding: Boolean(row.restricted_safeguarding),
      external_responder_partner: row.external_responder_partner ? String(row.external_responder_partner) : null,
      external_responder_accepted: Boolean(row.external_responder_accepted),
      external_responder_recorded_by: row.external_responder_recorded_by ? String(row.external_responder_recorded_by) : null,
      external_responder_recorded_at: row.external_responder_recorded_at ? String(row.external_responder_recorded_at) : null,
      overdue_escalated_at: row.overdue_escalated_at ? String(row.overdue_escalated_at) : null,
      victim_confirmed_continuation:
        row.victim_confirmed_continuation === null || row.victim_confirmed_continuation === undefined
          ? null
          : Boolean(row.victim_confirmed_continuation),
      closed_at: row.closed_at ? String(row.closed_at) : null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      request: reqRow ? this.mapRequest(reqRow) : undefined,
    };
  }

  createSupportRequestAndCase(input: {
    requester_user_id: string | null;
    is_anonymous: boolean;
    is_third_party_report: boolean;
    third_party_relationship?: string;
    information_basis?: "firsthand" | "suspected";
    abuse_types: AbuseType[];
    support_needed: SupportNeed[];
    urgency: UrgencyLevel;
    preferred_language: "en" | "hi";
    district: string;
    safe_contact_method: SafeContactMethod;
    safe_contact_value?: string;
    safe_contact_time?: string;
    safe_cover_phrase?: string;
    description?: string;
    ai_suggested_categories?: string[];
    primary_category: string;
    scenario_code: ScenarioCode;
    restricted_safeguarding: boolean;
    consent: {
      data_collection_accepted: boolean;
      confidentiality_limits_acknowledged: boolean;
      safe_contact_authorized: boolean;
    };
  }): { supportCase: SupportCase; accessPin: string } {
    const now = new Date().toISOString();
    const requestId = crypto.randomUUID();
    const caseId = crypto.randomUUID();
    const rand = crypto.randomInt(100000, 999999);
    const refCode = `SN-${new Date().getFullYear()}-${rand}`;
    const accessPin = String(crypto.randomInt(100000, 999999));

    this.db.prepare(`
      INSERT INTO support_requests (
        id, reference_code, access_pin_hash, requester_user_id, is_anonymous, is_third_party_report,
        third_party_relationship, information_basis, abuse_types_json, support_needed_json, urgency,
        preferred_language, district, safe_contact_method, safe_contact_value, safe_contact_time,
        safe_cover_phrase, description, ai_suggested_categories_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      requestId,
      refCode,
      hashSecret(accessPin),
      input.requester_user_id,
      input.is_anonymous ? 1 : 0,
      input.is_third_party_report ? 1 : 0,
      input.third_party_relationship ?? null,
      input.information_basis ?? null,
      JSON.stringify(input.abuse_types),
      JSON.stringify(input.support_needed),
      input.urgency,
      input.preferred_language,
      input.district,
      input.safe_contact_method,
      input.safe_contact_value ?? null,
      input.safe_contact_time ?? null,
      input.safe_cover_phrase ?? null,
      input.description ?? null,
      JSON.stringify(input.ai_suggested_categories ?? []),
      now
    );

    this.db.prepare(`
      INSERT INTO consent_records (
        id, request_id, user_id, consent_version, data_collection_accepted,
        confidentiality_limits_acknowledged, safe_contact_authorized, created_at
      ) VALUES (?, ?, ?, '1.0', ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      requestId,
      input.requester_user_id,
      input.consent.data_collection_accepted ? 1 : 0,
      input.consent.confidentiality_limits_acknowledged ? 1 : 0,
      input.consent.safe_contact_authorized ? 1 : 0,
      now
    );

    const initialStatus: CaseStatus = "awaiting_coordinator_review";
    this.db.prepare(`
      INSERT INTO cases (
        id, request_id, case_reference, victim_user_id, status, urgency,
        primary_category, scenario_code, restricted_safeguarding, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      caseId,
      requestId,
      refCode,
      input.requester_user_id,
      initialStatus,
      input.urgency,
      input.primary_category,
      input.scenario_code,
      input.restricted_safeguarding ? 1 : 0,
      now,
      now
    );

    this.db.prepare(`
      INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
      VALUES (?, ?, 'submitted', ?, ?, 'Request submitted and queued for human coordinator review', ?)
    `).run(crypto.randomUUID(), caseId, initialStatus, input.requester_user_id, now);

    return { supportCase: this.getCaseById(caseId)!, accessPin };
  }

  lookupAnonymousCase(referenceCode: string, pin: string): SupportCase | null {
    const req = this.db
      .prepare("SELECT * FROM support_requests WHERE reference_code = ?")
      .get(referenceCode.trim().toUpperCase()) as Record<string, unknown> | undefined;
    if (!req || !req.access_pin_hash) return null;
    if (!verifySecret(pin.trim(), String(req.access_pin_hash))) return null;
    const caseRow = this.db
      .prepare("SELECT * FROM cases WHERE request_id = ?")
      .get(String(req.id)) as Record<string, unknown> | undefined;
    return caseRow ? this.mapCase(caseRow) : null;
  }

  getCaseById(caseId: string): SupportCase | null {
    const row = this.db.prepare("SELECT * FROM cases WHERE id = ?").get(caseId) as Record<string, unknown> | undefined;
    return row ? this.mapCase(row) : null;
  }

  listCasesForUser(user: AppUser): SupportCase[] {
    if (user.roles.includes("admin") || user.roles.includes("emergency_admin")) {
      const rows = this.db.prepare("SELECT * FROM cases ORDER BY created_at DESC").all() as Array<Record<string, unknown>>;
      return rows.map((r) => this.mapCase(r));
    }
    if (user.roles.includes("coordinator")) {
      const rows = this.db
        .prepare("SELECT * FROM cases WHERE restricted_safeguarding = 0 OR assigned_coordinator_id = ? OR assigned_coordinator_id IS NULL ORDER BY created_at DESC")
        .all(user.id) as Array<Record<string, unknown>>;
      return rows.map((r) => this.mapCase(r));
    }
    if (user.roles.includes("professional")) {
      const prof = this.getProfessionalByUserId(user.id);
      if (!prof) return [];
      const rows = this.db
        .prepare(`
          SELECT DISTINCT c.* FROM cases c
          JOIN referrals r ON r.case_id = c.id
          WHERE r.professional_id = ? AND r.status IN ('pending', 'accepted', 'completed')
          ORDER BY c.created_at DESC
        `)
        .all(prof.id) as Array<Record<string, unknown>>;
      return rows.map((r) => this.mapCase(r));
    }
    const rows = this.db
      .prepare("SELECT * FROM cases WHERE victim_user_id = ? ORDER BY created_at DESC")
      .all(user.id) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapCase(r));
  }

  canUserAccessCase(user: AppUser, caseId: string): boolean {
    const c = this.getCaseById(caseId);
    if (!c) return false;
    if (user.roles.includes("admin") || user.roles.includes("emergency_admin")) return true;
    if (user.roles.includes("coordinator")) {
      if (!c.restricted_safeguarding) return true;
      return c.assigned_coordinator_id === null || c.assigned_coordinator_id === user.id;
    }
    if (user.roles.includes("victim") && c.victim_user_id === user.id) return true;
    if (user.roles.includes("professional")) {
      const prof = this.getProfessionalByUserId(user.id);
      if (!prof) return false;
      const ref = this.db
        .prepare("SELECT id FROM referrals WHERE case_id = ? AND professional_id = ? AND status IN ('pending', 'accepted', 'completed')")
        .get(caseId, prof.id);
      return Boolean(ref);
    }
    return false;
  }

  assignCoordinator(caseId: string, coordinatorId: string, assignedBy: string): SupportCase | null {
    const c = this.getCaseById(caseId);
    if (!c) return null;
    const now = new Date().toISOString();
    this.db.prepare("UPDATE case_assignments SET active = 0 WHERE case_id = ?").run(caseId);
    this.db.prepare(`
      INSERT INTO case_assignments (id, case_id, coordinator_id, assigned_by, active, assigned_at)
      VALUES (?, ?, ?, ?, 1, ?)
    `).run(crypto.randomUUID(), caseId, coordinatorId, assignedBy, now);
    const nextStatus: CaseStatus =
      c.status === "submitted" || c.status === "awaiting_coordinator_review" ? "under_review" : c.status;
    this.db.prepare("UPDATE cases SET assigned_coordinator_id = ?, status = ?, updated_at = ? WHERE id = ?").run(
      coordinatorId,
      nextStatus,
      now,
      caseId
    );
    if (nextStatus !== c.status) {
      this.db.prepare(`
        INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
        VALUES (?, ?, ?, ?, ?, 'Coordinator assigned and review started', ?)
      `).run(crypto.randomUUID(), caseId, c.status, nextStatus, assignedBy, now);
    }
    return this.getCaseById(caseId);
  }

  updateCaseStatus(
    caseId: string,
    toStatus: CaseStatus,
    changedBy: string,
    reason?: string
  ): SupportCase | null {
    const c = this.getCaseById(caseId);
    if (!c) return null;
    const now = new Date().toISOString();
    const closedAt = toStatus === "closed_by_user" || toStatus === "referral_completed" ? now : c.closed_at;
    const escalatedAt = toStatus === "escalated" ? now : c.overdue_escalated_at;
    this.db.prepare(`
      UPDATE cases SET status = ?, closed_at = ?, overdue_escalated_at = ?, updated_at = ? WHERE id = ?
    `).run(toStatus, closedAt, escalatedAt, now, caseId);
    this.db.prepare(`
      INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), caseId, c.status, toStatus, changedBy, reason ?? null, now);
    return this.getCaseById(caseId);
  }

  recordVictimContinuation(caseId: string, continueSupport: boolean, userId: string): SupportCase | null {
    const c = this.getCaseById(caseId);
    if (!c) return null;
    const now = new Date().toISOString();
    const nextStatus: CaseStatus = continueSupport ? "support_in_progress" : "closed_by_user";
    this.db.prepare(`
      UPDATE cases SET victim_confirmed_continuation = ?, status = ?, closed_at = ?, updated_at = ? WHERE id = ?
    `).run(continueSupport ? 1 : 0, nextStatus, continueSupport ? null : now, now, caseId);
    this.db.prepare(`
      INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      caseId,
      c.status,
      nextStatus,
      userId,
      continueSupport ? "Help seeker confirmed continuing with assigned professional" : "Help seeker chose to close case",
      now
    );
    return this.getCaseById(caseId);
  }

  recordExternalEmergencyPartner(
    caseId: string,
    partnerName: string,
    accepted: boolean,
    recordedBy: string
  ): SupportCase | null {
    const c = this.getCaseById(caseId);
    if (!c) return null;
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE cases
      SET external_responder_partner = ?, external_responder_accepted = ?,
          external_responder_recorded_by = ?, external_responder_recorded_at = ?, updated_at = ?
      WHERE id = ?
    `).run(partnerName, accepted ? 1 : 0, recordedBy, now, now, caseId);
    this.db.prepare(`
      INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      caseId,
      c.status,
      c.status,
      recordedBy,
      `External partner "${partnerName}" referral status recorded: ${accepted ? "ACCEPTED" : "PENDING / NOT ACCEPTED"}`,
      now
    );
    return this.getCaseById(caseId);
  }

  getCaseHistory(caseId: string): CaseStatusHistory[] {
    const rows = this.db
      .prepare(`
        SELECT h.*, u.display_name as changed_by_name
        FROM case_status_history h
        LEFT JOIN users u ON u.id = h.changed_by
        WHERE h.case_id = ?
        ORDER BY h.created_at ASC
      `)
      .all(caseId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      case_id: String(r.case_id),
      from_status: r.from_status ? String(r.from_status) : null,
      to_status: r.to_status as CaseStatus,
      changed_by: r.changed_by ? String(r.changed_by) : null,
      changed_by_name: r.changed_by_name ? String(r.changed_by_name) : null,
      reason: r.reason ? String(r.reason) : null,
      created_at: String(r.created_at),
    }));
  }

  addCoordinatorNote(caseId: string, authorId: string, note: string, isSafeguardingAlert = false): CoordinatorNote {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO coordinator_notes (id, case_id, author_id, note, is_safeguarding_alert, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, caseId, authorId, note, isSafeguardingAlert ? 1 : 0, now);
    const author = this.getUserById(authorId);
    return {
      id,
      case_id: caseId,
      author_id: authorId,
      author_name: author?.display_name,
      note,
      is_safeguarding_alert: isSafeguardingAlert,
      created_at: now,
    };
  }

  listCoordinatorNotes(caseId: string): CoordinatorNote[] {
    const rows = this.db
      .prepare(`
        SELECT n.*, u.display_name as author_name
        FROM coordinator_notes n
        JOIN users u ON u.id = n.author_id
        WHERE n.case_id = ?
        ORDER BY n.created_at DESC
      `)
      .all(caseId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      case_id: String(r.case_id),
      author_id: String(r.author_id),
      author_name: String(r.author_name),
      note: String(r.note),
      is_safeguarding_alert: Boolean(r.is_safeguarding_alert),
      created_at: String(r.created_at),
    }));
  }

  // -------------------- REFERRALS --------------------

  private mapReferral(row: Record<string, unknown>): Referral {
    let dossier: HandoffDossier | null = null;
    if (typeof row.handoff_dossier_json === "string" && row.handoff_dossier_json) {
      try {
        dossier = JSON.parse(row.handoff_dossier_json) as HandoffDossier;
      } catch {
        dossier = null;
      }
    }
    const dueMs = new Date(String(row.response_due_at)).getTime();
    const diffHours = Math.round(((dueMs - Date.now()) / 3600000) * 10) / 10;
    const isPending = row.status === "pending";
    const identityRevealed = Boolean(row.identity_revealed);

    return {
      id: String(row.id),
      case_id: String(row.case_id),
      case_reference: row.case_reference ? String(row.case_reference) : undefined,
      case_category: row.primary_category ? String(row.primary_category) : undefined,
      case_urgency: row.case_urgency ? (row.case_urgency as UrgencyLevel) : undefined,
      case_district: row.case_district ? String(row.case_district) : undefined,
      case_language: row.case_language ? String(row.case_language) : undefined,
      case_safe_contact_method: row.case_safe_contact_method
        ? (row.case_safe_contact_method as SafeContactMethod)
        : undefined,
      case_safe_contact_time:
        dossier && !dossier.share_safe_window
          ? null
          : row.case_safe_contact_time
            ? String(row.case_safe_contact_time)
            : null,
      case_safe_cover_phrase:
        dossier && !dossier.share_cover_phrase
          ? null
          : row.case_safe_cover_phrase
            ? String(row.case_safe_cover_phrase)
            : null,
      case_safe_contact_value:
        identityRevealed && row.case_safe_contact_value
          ? String(row.case_safe_contact_value)
          : null,
      professional_id: String(row.professional_id),
      professional_name: row.professional_name ? String(row.professional_name) : undefined,
      professional_category: row.professional_category as ProfessionalCategory | undefined,
      care_role: row.care_role
        ? String(row.care_role)
        : (row.professional_category ? String(row.professional_category) : undefined),
      referred_by: String(row.referred_by),
      match_score: Number(row.match_score),
      match_reasons: parseJsonArray<string>(row.match_reasons_json),
      status: row.status as ReferralStatus,
      coordinator_brief: row.coordinator_brief ? String(row.coordinator_brief) : null,
      handoff_dossier: dossier,
      identity_revealed: identityRevealed,
      identity_revealed_at: row.identity_revealed_at ? String(row.identity_revealed_at) : null,
      checkin_status: row.checkin_status ? (row.checkin_status as ReferralCheckinStatus) : null,
      checkin_note: row.checkin_note ? String(row.checkin_note) : null,
      checkin_at: row.checkin_at ? String(row.checkin_at) : null,
      professional_response_note: row.professional_response_note ? String(row.professional_response_note) : null,
      progress_notes: row.progress_notes ? String(row.progress_notes) : null,
      response_due_at: String(row.response_due_at),
      is_sla_overdue: isPending && diffHours <= 0,
      sla_hours_remaining: isPending ? diffHours : undefined,
      responded_at: row.responded_at ? String(row.responded_at) : null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  createReferral(input: {
    case_id: string;
    professional_id: string;
    referred_by: string;
    match_score: number;
    match_reasons: string[];
    care_role?: string;
    coordinator_brief?: string;
    handoff_dossier?: HandoffDossier | null;
    due_hours?: number;
  }): Referral {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const supportCase = this.getCaseById(input.case_id);
    const defaultHours =
      supportCase?.urgency === "immediate_danger" || supportCase?.urgency === "urgent"
        ? 4
        : env.ESCALATION_REFERRAL_RESPONSE_HOURS;
    const due = new Date(Date.now() + (input.due_hours ?? defaultHours) * 3600 * 1000).toISOString();
    const prof = this.getProfessionalById(input.professional_id);
    this.db.prepare(`
      INSERT INTO referrals (
        id, case_id, professional_id, referred_by, match_score, match_reasons_json,
        status, care_role, coordinator_brief, handoff_dossier_json, identity_revealed,
        response_due_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, 0, ?, ?, ?)
    `).run(
      id,
      input.case_id,
      input.professional_id,
      input.referred_by,
      input.match_score,
      JSON.stringify(input.match_reasons),
      input.care_role ?? prof?.category ?? null,
      input.coordinator_brief ?? null,
      input.handoff_dossier ? JSON.stringify(input.handoff_dossier) : null,
      due,
      now,
      now
    );

    // Do not downgrade an already-active multi-specialist Care Team case
    if (
      supportCase &&
      !["professional_assigned", "support_in_progress"].includes(supportCase.status)
    ) {
      this.updateCaseStatus(
        input.case_id,
        "awaiting_professional_acceptance",
        input.referred_by,
        `Referral invitation sent to verified ${prof?.category?.replace(/_/g, " ") || "professional"}`
      );
    }

    return this.getReferralById(id)!;
  }

  getReferralById(id: string): Referral | null {
    const row = this.db
      .prepare(`
        SELECT r.*, c.case_reference, c.primary_category, c.urgency as case_urgency,
               sr.district as case_district, sr.preferred_language as case_language,
               sr.safe_contact_method as case_safe_contact_method,
               sr.safe_contact_time as case_safe_contact_time,
               sr.safe_cover_phrase as case_safe_cover_phrase,
               sr.safe_contact_value as case_safe_contact_value,
               p.full_name as professional_name, p.category as professional_category
        FROM referrals r
        JOIN cases c ON c.id = r.case_id
        JOIN support_requests sr ON sr.id = c.request_id
        JOIN professional_profiles p ON p.id = r.professional_id
        WHERE r.id = ?
      `)
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapReferral(row) : null;
  }

  listReferralsForCase(caseId: string): Referral[] {
    const rows = this.db
      .prepare(`
        SELECT r.*, c.case_reference, c.primary_category, c.urgency as case_urgency,
               sr.district as case_district, sr.preferred_language as case_language,
               sr.safe_contact_method as case_safe_contact_method,
               sr.safe_contact_time as case_safe_contact_time,
               sr.safe_cover_phrase as case_safe_cover_phrase,
               sr.safe_contact_value as case_safe_contact_value,
               p.full_name as professional_name, p.category as professional_category
        FROM referrals r
        JOIN cases c ON c.id = r.case_id
        JOIN support_requests sr ON sr.id = c.request_id
        JOIN professional_profiles p ON p.id = r.professional_id
        WHERE r.case_id = ?
        ORDER BY r.created_at DESC
      `)
      .all(caseId) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapReferral(r));
  }

  listReferralsForProfessional(professionalId: string): Referral[] {
    const rows = this.db
      .prepare(`
        SELECT r.*, c.case_reference, c.primary_category, c.urgency as case_urgency,
               sr.district as case_district, sr.preferred_language as case_language,
               sr.safe_contact_method as case_safe_contact_method,
               sr.safe_contact_time as case_safe_contact_time,
               sr.safe_cover_phrase as case_safe_cover_phrase,
               sr.safe_contact_value as case_safe_contact_value,
               p.full_name as professional_name, p.category as professional_category
        FROM referrals r
        JOIN cases c ON c.id = r.case_id
        JOIN support_requests sr ON sr.id = c.request_id
        JOIN professional_profiles p ON p.id = r.professional_id
        WHERE r.professional_id = ?
        ORDER BY r.created_at DESC
      `)
      .all(professionalId) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapReferral(r));
  }

  setReferralIdentityReveal(referralId: string, reveal: boolean): Referral | null {
    const ref = this.getReferralById(referralId);
    if (!ref) return null;
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE referrals
      SET identity_revealed = ?, identity_revealed_at = ?, updated_at = ?
      WHERE id = ?
    `).run(reveal ? 1 : 0, reveal ? now : null, now, referralId);
    return this.getReferralById(referralId);
  }

  recordReferralCheckin(
    referralId: string,
    outcome: ReferralCheckinStatus,
    actorUserId: string,
    note?: string
  ): Referral | null {
    const ref = this.getReferralById(referralId);
    if (!ref) return null;
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE referrals
      SET checkin_status = ?, checkin_note = ?, checkin_at = ?, updated_at = ?
      WHERE id = ?
    `).run(outcome, note ?? null, now, now, referralId);

    if (outcome === "connected") {
      this.updateCaseStatus(
        ref.case_id,
        "support_in_progress",
        actorUserId,
        `Help seeker 48h check-in: safely connected with ${ref.professional_name}`
      );
    } else if (outcome === "switch_requested") {
      this.updateCaseStatus(
        ref.case_id,
        "professional_matching",
        actorUserId,
        `Help seeker 48h check-in requested a different professional (replacing ${ref.professional_name})`
      );
    } else {
      this.db.prepare(`
        INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        ref.case_id,
        this.getCaseById(ref.case_id)?.status ?? "professional_assigned",
        this.getCaseById(ref.case_id)?.status ?? "professional_assigned",
        actorUserId,
        `Help seeker 48h check-in: still waiting for contact from ${ref.professional_name}`,
        now
      );
    }

    return this.getReferralById(referralId);
  }

  rerouteReferral(input: {
    old_referral_id: string;
    new_professional_id: string;
    referred_by: string;
    match_score: number;
    match_reasons: string[];
    reason?: string;
    coordinator_brief?: string;
    handoff_dossier?: HandoffDossier | null;
    due_hours?: number;
  }): { cancelled: Referral; replacement: Referral } | null {
    const oldRef = this.getReferralById(input.old_referral_id);
    if (!oldRef) return null;
    const now = new Date().toISOString();
    const newStatus: ReferralStatus = oldRef.status === "pending" ? "expired" : "cancelled";
    this.db.prepare(`
      UPDATE referrals
      SET status = ?, identity_revealed = 0, updated_at = ?
      WHERE id = ?
    `).run(newStatus, now, oldRef.id);

    this.db.prepare(`
      INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by, reason, created_at)
      VALUES (?, ?, ?, 'professional_matching', ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      oldRef.case_id,
      this.getCaseById(oldRef.case_id)?.status ?? "awaiting_professional_acceptance",
      input.referred_by,
      input.reason || `Coordinator re-routed stalled referral from ${oldRef.professional_name} to alternative verified match`,
      now
    );

    const replacement = this.createReferral({
      case_id: oldRef.case_id,
      professional_id: input.new_professional_id,
      referred_by: input.referred_by,
      match_score: input.match_score,
      match_reasons: input.match_reasons,
      coordinator_brief: input.coordinator_brief ?? oldRef.coordinator_brief ?? undefined,
      handoff_dossier: input.handoff_dossier ?? oldRef.handoff_dossier ?? undefined,
      due_hours: input.due_hours,
    });

    return {
      cancelled: this.getReferralById(oldRef.id)!,
      replacement,
    };
  }

  respondToReferral(
    referralId: string,
    actorUserId: string,
    decision: "accepted" | "declined" | "completed",
    note?: string
  ): Referral | null {
    const ref = this.getReferralById(referralId);
    if (!ref) return null;
    const now = new Date().toISOString();
    if (decision === "completed") {
      this.db.prepare(`
        UPDATE referrals SET status = 'completed', progress_notes = ?, updated_at = ? WHERE id = ?
      `).run(note ?? ref.progress_notes, now, referralId);
      this.updateCaseStatus(ref.case_id, "referral_completed", actorUserId, "Professional marked referral completed");
    } else {
      this.db.prepare(`
        UPDATE referrals SET status = ?, professional_response_note = ?, responded_at = ?, updated_at = ? WHERE id = ?
      `).run(decision, note ?? null, now, now, referralId);

      if (decision === "accepted") {
        this.updateCaseStatus(
          ref.case_id,
          "professional_assigned",
          actorUserId,
          `Verified professional (${ref.professional_name}) accepted referral`
        );
      } else {
        this.updateCaseStatus(
          ref.case_id,
          "professional_matching",
          actorUserId,
          `Referral declined; returned to coordinator for alternative professional matching`
        );
      }
    }
    return this.getReferralById(referralId);
  }

  updateReferralProgress(referralId: string, progressNotes: string): Referral | null {
    const ref = this.getReferralById(referralId);
    if (!ref) return null;
    const now = new Date().toISOString();
    this.db.prepare("UPDATE referrals SET progress_notes = ?, updated_at = ? WHERE id = ?").run(
      progressNotes,
      now,
      referralId
    );
    return this.getReferralById(referralId);
  }

  findOverdueReferrals(): Referral[] {
    const now = new Date().toISOString();
    const rows = this.db
      .prepare(`
        SELECT r.*, c.case_reference, c.primary_category, c.urgency as case_urgency,
               sr.district as case_district, sr.preferred_language as case_language,
               p.full_name as professional_name, p.category as professional_category
        FROM referrals r
        JOIN cases c ON c.id = r.case_id
        JOIN support_requests sr ON sr.id = c.request_id
        JOIN professional_profiles p ON p.id = r.professional_id
        WHERE r.status = 'pending' AND r.response_due_at < ?
      `)
      .all(now) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapReferral(r));
  }

  // -------------------- MESSAGES --------------------

  listMessages(caseId: string): CaseMessage[] {
    const rows = this.db
      .prepare(`
        SELECT m.*, u.display_name as sender_name
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        WHERE m.case_id = ?
        ORDER BY m.created_at ASC
      `)
      .all(caseId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      case_id: String(r.case_id),
      sender_id: String(r.sender_id),
      sender_name: String(r.sender_name),
      sender_role: String(r.sender_role),
      body: String(r.body),
      is_read: Boolean(r.is_read),
      created_at: String(r.created_at),
    }));
  }

  addMessage(caseId: string, senderId: string, senderRole: string, body: string): CaseMessage {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO messages (id, case_id, sender_id, sender_role, body, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(id, caseId, senderId, senderRole, body, now);
    const sender = this.getUserById(senderId);
    return {
      id,
      case_id: caseId,
      sender_id: senderId,
      sender_name: sender?.display_name,
      sender_role: senderRole,
      body,
      is_read: false,
      created_at: now,
    };
  }

  // -------------------- ATTACHMENTS --------------------

  addAttachment(input: Omit<CaseAttachment, "id" | "created_at">): CaseAttachment {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO case_attachments (id, case_id, uploaded_by, storage_path, file_name, mime_type, file_size_bytes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.case_id, input.uploaded_by, input.storage_path, input.file_name, input.mime_type, input.file_size_bytes, now);
    return { id, ...input, created_at: now };
  }

  listAttachments(caseId: string): CaseAttachment[] {
    const rows = this.db
      .prepare("SELECT * FROM case_attachments WHERE case_id = ? ORDER BY created_at DESC")
      .all(caseId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      case_id: String(r.case_id),
      uploaded_by: String(r.uploaded_by),
      storage_path: String(r.storage_path),
      file_name: String(r.file_name),
      mime_type: String(r.mime_type),
      file_size_bytes: Number(r.file_size_bytes),
      created_at: String(r.created_at),
    }));
  }

  // -------------------- DIRECTORY: HELPLINES, LOCATIONS, ORGS --------------------

  listHelplines(includeInactive = false): Helpline[] {
    const sql = includeInactive
      ? "SELECT * FROM helplines ORDER BY category ASC, name ASC"
      : "SELECT * FROM helplines WHERE is_active = 1 ORDER BY category ASC, name ASC";
    const rows = this.db.prepare(sql).all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      number: String(r.number),
      category: String(r.category),
      service_description: String(r.service_description),
      operating_hours: String(r.operating_hours),
      applicable_location: String(r.applicable_location),
      official_website: r.official_website ? String(r.official_website) : null,
      official_source: String(r.official_source),
      last_verified_date: String(r.last_verified_date),
      is_active: Boolean(r.is_active),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  upsertHelpline(
    id: string | null,
    data: Omit<Helpline, "id" | "created_at" | "updated_at">,
    adminId: string
  ): Helpline {
    const now = new Date().toISOString();
    const targetId = id || crypto.randomUUID();
    if (!id) {
      this.db.prepare(`
        INSERT INTO helplines (id, name, number, category, service_description, operating_hours, applicable_location, official_website, official_source, last_verified_date, is_active, updated_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        targetId, data.name, data.number, data.category, data.service_description,
        data.operating_hours, data.applicable_location, data.official_website,
        data.official_source, data.last_verified_date, data.is_active ? 1 : 0, adminId, now, now
      );
    } else {
      this.db.prepare(`
        UPDATE helplines
        SET name = ?, number = ?, category = ?, service_description = ?, operating_hours = ?,
            applicable_location = ?, official_website = ?, official_source = ?,
            last_verified_date = ?, is_active = ?, updated_by = ?, updated_at = ?
        WHERE id = ?
      `).run(
        data.name, data.number, data.category, data.service_description, data.operating_hours,
        data.applicable_location, data.official_website, data.official_source,
        data.last_verified_date, data.is_active ? 1 : 0, adminId, now, targetId
      );
    }
    return this.listHelplines(true).find((h) => h.id === targetId)!;
  }

  listSupportLocations(filters?: { district?: string; location_type?: string }): SupportLocation[] {
    const clauses = ["is_verified = 1"];
    const params: string[] = [];
    if (filters?.district) {
      clauses.push("LOWER(district) LIKE ?");
      params.push(`%${filters.district.toLowerCase()}%`);
    }
    if (filters?.location_type) {
      clauses.push("location_type = ?");
      params.push(filters.location_type);
    }
    const rows = this.db
      .prepare(`SELECT * FROM support_locations WHERE ${clauses.join(" AND ")} ORDER BY name ASC`)
      .all(...params) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      organization_id: r.organization_id ? String(r.organization_id) : null,
      name: String(r.name),
      location_type: String(r.location_type),
      district: String(r.district),
      state: String(r.state),
      address: String(r.address),
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      phone: r.phone ? String(r.phone) : null,
      operating_hours: r.operating_hours ? String(r.operating_hours) : null,
      languages: parseJsonArray<string>(r.languages_json),
      is_verified: Boolean(r.is_verified),
      is_synthetic_demo: Boolean(r.is_synthetic_demo),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  listOrganizations(includeUnverified = false): Organization[] {
    const sql = includeUnverified
      ? "SELECT * FROM organizations ORDER BY name ASC"
      : "SELECT * FROM organizations WHERE is_verified = 1 ORDER BY name ASC";
    const rows = this.db.prepare(sql).all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      org_type: String(r.org_type),
      registration_number: r.registration_number ? String(r.registration_number) : null,
      district: String(r.district),
      state: String(r.state),
      address: r.address ? String(r.address) : null,
      contact_phone: r.contact_phone ? String(r.contact_phone) : null,
      contact_email: r.contact_email ? String(r.contact_email) : null,
      website: r.website ? String(r.website) : null,
      services: parseJsonArray<string>(r.services_json),
      languages: parseJsonArray<string>(r.languages_json),
      is_verified: Boolean(r.is_verified),
      is_synthetic_demo: Boolean(r.is_synthetic_demo),
      verified_at: r.verified_at ? String(r.verified_at) : null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  createOrganization(data: {
    name: string;
    org_type: string;
    registration_number?: string;
    district: string;
    state?: string;
    address?: string;
    contact_phone?: string;
    contact_email?: string;
    website?: string;
    services?: string[];
    languages?: string[];
    is_verified?: boolean;
  }): Organization {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO organizations (id, name, org_type, registration_number, district, state, address, contact_phone, contact_email, website, services_json, languages_json, is_verified, is_synthetic_demo, verified_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
    `).run(
      id, data.name, data.org_type, data.registration_number ?? null, data.district,
      data.state ?? "Karnataka", data.address ?? null, data.contact_phone ?? null,
      data.contact_email ?? null, data.website ?? null,
      JSON.stringify(data.services ?? []), JSON.stringify(data.languages ?? ["en", "hi"]),
      data.is_verified ? 1 : 0, data.is_verified ? now : null, now, now
    );
    return this.listOrganizations(true).find((o) => o.id === id)!;
  }

  // -------------------- NOTIFICATIONS, COMPLAINTS, AUDIT --------------------

  createNotification(input: {
    user_id: string;
    case_id?: string | null;
    channel?: "in_app" | "email" | "sms";
    title: string;
    discreet_message: string;
    delivery_status?: "delivered" | "queued" | "unavailable_unconfigured" | "failed";
  }): NotificationItem {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO notifications (id, user_id, case_id, channel, title, discreet_message, delivery_status, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      id,
      input.user_id,
      input.case_id ?? null,
      input.channel ?? "in_app",
      input.title,
      input.discreet_message,
      input.delivery_status ?? "delivered",
      now
    );
    return {
      id,
      user_id: input.user_id,
      case_id: input.case_id ?? null,
      channel: input.channel ?? "in_app",
      title: input.title,
      discreet_message: input.discreet_message,
      delivery_status: input.delivery_status ?? "delivered",
      is_read: false,
      created_at: now,
    };
  }

  listNotifications(userId: string): NotificationItem[] {
    const rows = this.db
      .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      case_id: r.case_id ? String(r.case_id) : null,
      channel: r.channel as "in_app" | "email" | "sms",
      title: String(r.title),
      discreet_message: String(r.discreet_message),
      delivery_status: r.delivery_status as NotificationItem["delivery_status"],
      is_read: Boolean(r.is_read),
      created_at: String(r.created_at),
    }));
  }

  markNotificationRead(notificationId: string, userId: string): void {
    this.db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(notificationId, userId);
  }

  createComplaint(input: {
    submitted_by: string | null;
    case_reference?: string;
    complaint_type: string;
    subject: string;
    details: string;
  }): ComplaintItem {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO complaints (id, submitted_by, case_reference, complaint_type, subject, details, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)
    `).run(id, input.submitted_by, input.case_reference ?? null, input.complaint_type, input.subject, input.details, now, now);
    return this.listComplaints().find((c) => c.id === id)!;
  }

  listComplaints(): ComplaintItem[] {
    const rows = this.db.prepare("SELECT * FROM complaints ORDER BY created_at DESC").all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      submitted_by: r.submitted_by ? String(r.submitted_by) : null,
      case_reference: r.case_reference ? String(r.case_reference) : null,
      complaint_type: String(r.complaint_type),
      subject: String(r.subject),
      details: String(r.details),
      status: r.status as ComplaintItem["status"],
      admin_resolution: r.admin_resolution ? String(r.admin_resolution) : null,
      resolved_by: r.resolved_by ? String(r.resolved_by) : null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  resolveComplaint(id: string, status: ComplaintItem["status"], resolution: string, adminId: string): ComplaintItem | null {
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE complaints SET status = ?, admin_resolution = ?, resolved_by = ?, updated_at = ? WHERE id = ?
    `).run(status, resolution, adminId, now, id);
    return this.listComplaints().find((c) => c.id === id) ?? null;
  }

  addAuditLog(input: {
    actor_user_id: string | null;
    actor_role: string;
    action: string;
    resource_type: string;
    resource_id?: string | null;
    metadata?: Record<string, unknown>;
  }): void {
    // Strip any accidental sensitive keys before logging
    const safeMeta: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input.metadata ?? {})) {
      if (/(password|token|secret|description|body|message|phone|email|pin)/i.test(k)) continue;
      safeMeta[k] = v;
    }
    this.db.prepare(`
      INSERT INTO audit_logs (id, actor_user_id, actor_role, action, resource_type, resource_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      input.actor_user_id,
      input.actor_role,
      input.action,
      input.resource_type,
      input.resource_id ?? null,
      JSON.stringify(safeMeta),
      new Date().toISOString()
    );
  }

  listAuditLogs(limit = 100): AuditLogItem[] {
    const rows = this.db
      .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
      .all(limit) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      actor_user_id: r.actor_user_id ? String(r.actor_user_id) : null,
      actor_role: String(r.actor_role),
      action: String(r.action),
      resource_type: String(r.resource_type),
      resource_id: r.resource_id ? String(r.resource_id) : null,
      metadata: (() => {
        try {
          return JSON.parse(String(r.metadata_json));
        } catch {
          return {};
        }
      })(),
      created_at: String(r.created_at),
    }));
  }

  // -------------------- AGGREGATE PRIVACY-SAFE METRICS --------------------

  getAdminAggregateStats() {
    const totalCases = (this.db.prepare("SELECT COUNT(*) as c FROM cases").get() as { c: number }).c;
    const openCases = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM cases WHERE status NOT IN ('closed_by_user', 'referral_completed')")
        .get() as { c: number }
    ).c;
    const urgentCases = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM cases WHERE urgency IN ('immediate_danger', 'urgent') AND status NOT IN ('closed_by_user', 'referral_completed')")
        .get() as { c: number }
    ).c;
    const escalatedCases = (
      this.db.prepare("SELECT COUNT(*) as c FROM cases WHERE status = 'escalated'").get() as { c: number }
    ).c;
    const pendingVerifications = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM professional_profiles WHERE verification_status IN ('pending', 'under_review')")
        .get() as { c: number }
    ).c;
    const verifiedProfessionals = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM professional_profiles WHERE verification_status = 'verified'")
        .get() as { c: number }
    ).c;
    const byCategory = this.db
      .prepare("SELECT primary_category as category, COUNT(*) as count FROM cases GROUP BY primary_category ORDER BY count DESC")
      .all() as Array<{ category: string; count: number }>;
    const byStatus = this.db
      .prepare("SELECT status, COUNT(*) as count FROM cases GROUP BY status ORDER BY count DESC")
      .all() as Array<{ status: string; count: number }>;
    const respondedReferrals = this.db
      .prepare("SELECT created_at, responded_at FROM referrals WHERE responded_at IS NOT NULL")
      .all() as Array<{ created_at: string; responded_at: string }>;
    const avgResponseHours =
      respondedReferrals.length === 0
        ? null
        : Number(
            (
              respondedReferrals.reduce((sum, r) => {
                const diff = (new Date(r.responded_at).getTime() - new Date(r.created_at).getTime()) / 3600000;
                return sum + Math.max(0, diff);
              }, 0) / respondedReferrals.length
            ).toFixed(2)
          );

    return {
      total_support_requests: totalCases,
      open_cases: openCases,
      urgent_open_cases: urgentCases,
      escalated_cases: escalatedCases,
      pending_professional_verifications: pendingVerifications,
      verified_professionals: verifiedProfessionals,
      avg_referral_response_hours: avgResponseHours,
      cases_by_category: byCategory,
      cases_by_status: byStatus,
    };
  }
}

export const store = new SafeNestStore();
