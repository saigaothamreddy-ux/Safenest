export type UserRole =
  | "victim"
  | "coordinator"
  | "professional"
  | "admin"
  | "emergency_admin";

export type ProfessionalCategory =
  | "lawyer"
  | "counsellor"
  | "doctor"
  | "social_worker"
  | "ngo_representative"
  | "shelter_representative";

export type VerificationStatus =
  | "pending"
  | "under_review"
  | "verified"
  | "rejected"
  | "suspended";

export type AbuseType =
  | "physical_violence"
  | "sexual_abuse"
  | "emotional_abuse"
  | "psychological_abuse"
  | "financial_abuse"
  | "technology_facilitated_abuse"
  | "child_abuse"
  | "elder_abuse_or_neglect"
  | "other_concerns";

export type SupportNeed =
  | "emergency_assistance"
  | "legal_advice"
  | "counselling"
  | "medical_assistance"
  | "shelter"
  | "social_worker"
  | "digital_safety"
  | "general_guidance";

export type UrgencyLevel =
  | "immediate_danger"
  | "urgent"
  | "non_emergency"
  | "information_only";

export type SafeContactMethod = "in_app" | "email" | "phone" | "sms" | "none";

export type CaseStatus =
  | "submitted"
  | "awaiting_coordinator_review"
  | "under_review"
  | "professional_matching"
  | "awaiting_professional_acceptance"
  | "professional_assigned"
  | "contact_requested"
  | "support_in_progress"
  | "referral_completed"
  | "closed_by_user"
  | "unable_to_connect"
  | "escalated";

export type ReferralStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "expired"
  | "completed"
  | "cancelled";

export type ScenarioCode = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J";

export interface AppUser {
  id: string;
  email: string;
  display_name: string;
  preferred_language: "en" | "hi";
  roles: UserRole[];
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface VictimProfile {
  id: string;
  user_id: string;
  district: string | null;
  state: string;
  safe_contact_method: SafeContactMethod;
  safe_contact_value: string | null;
  safe_contact_time: string | null;
  allow_email_notifications: boolean;
  allow_sms_notifications: boolean;
  discreet_notification_text: boolean;
  data_retention_days: number;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  org_type: string;
  registration_number: string | null;
  district: string;
  state: string;
  address: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  website: string | null;
  services: string[];
  languages: string[];
  is_verified: boolean;
  is_synthetic_demo: boolean;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfessionalProfile {
  id: string;
  user_id: string;
  organization_id: string | null;
  full_name: string;
  category: ProfessionalCategory;
  qualifications: string;
  licence_number: string | null;
  organization_name: string | null;
  experience_years: number;
  service_districts: string[];
  languages: string[];
  specializations: string[];
  availability_status: "available" | "limited" | "unavailable";
  availability_notes: string | null;
  contact_email: string;
  contact_phone: string | null;
  verification_status: VerificationStatus;
  is_synthetic_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupportRequest {
  id: string;
  reference_code: string;
  requester_user_id: string | null;
  is_anonymous: boolean;
  is_third_party_report: boolean;
  third_party_relationship: string | null;
  information_basis: "firsthand" | "suspected" | null;
  abuse_types: AbuseType[];
  support_needed: SupportNeed[];
  urgency: UrgencyLevel;
  preferred_language: "en" | "hi";
  district: string;
  safe_contact_method: SafeContactMethod;
  safe_contact_value: string | null;
  safe_contact_time: string | null;
  safe_cover_phrase: string | null;
  contact_redacted?: boolean;
  description: string | null;
  ai_suggested_categories: string[];
  created_at: string;
}

export interface SupportCase {
  id: string;
  request_id: string;
  case_reference: string;
  victim_user_id: string | null;
  assigned_coordinator_id: string | null;
  status: CaseStatus;
  urgency: UrgencyLevel;
  primary_category: string;
  scenario_code: ScenarioCode;
  restricted_safeguarding: boolean;
  external_responder_partner: string | null;
  external_responder_accepted: boolean;
  external_responder_recorded_by: string | null;
  external_responder_recorded_at: string | null;
  overdue_escalated_at: string | null;
  victim_confirmed_continuation: boolean | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  request?: SupportRequest;
  assigned_coordinator_name?: string | null;
}

export interface CaseStatusHistory {
  id: string;
  case_id: string;
  from_status: string | null;
  to_status: CaseStatus;
  changed_by: string | null;
  changed_by_name?: string | null;
  reason: string | null;
  created_at: string;
}

export interface CoordinatorNote {
  id: string;
  case_id: string;
  author_id: string;
  author_name?: string;
  note: string;
  is_safeguarding_alert: boolean;
  created_at: string;
}

export type ReferralCheckinStatus = "connected" | "waiting" | "switch_requested";

export interface HandoffDossier {
  summary: string;
  key_safety_notes?: string;
  share_description: boolean;
  share_safe_window: boolean;
  share_cover_phrase: boolean;
}

export interface Referral {
  id: string;
  case_id: string;
  case_reference?: string;
  case_category?: string;
  case_urgency?: UrgencyLevel;
  case_district?: string;
  case_language?: string;
  case_safe_contact_method?: SafeContactMethod;
  case_safe_contact_time?: string | null;
  case_safe_cover_phrase?: string | null;
  case_safe_contact_value?: string | null;
  professional_id: string;
  professional_name?: string;
  professional_category?: ProfessionalCategory;
  care_role?: string;
  referred_by: string;
  match_score: number;
  match_reasons: string[];
  status: ReferralStatus;
  coordinator_brief: string | null;
  handoff_dossier: HandoffDossier | null;
  identity_revealed: boolean;
  identity_revealed_at: string | null;
  checkin_status: ReferralCheckinStatus | null;
  checkin_note: string | null;
  checkin_at: string | null;
  professional_response_note: string | null;
  progress_notes: string | null;
  response_due_at: string;
  is_sla_overdue?: boolean;
  sla_hours_remaining?: number;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaseMessage {
  id: string;
  case_id: string;
  sender_id: string;
  sender_name?: string;
  sender_role: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface Helpline {
  id: string;
  name: string;
  number: string;
  category: string;
  service_description: string;
  operating_hours: string;
  applicable_location: string;
  official_website: string | null;
  official_source: string;
  last_verified_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupportLocation {
  id: string;
  organization_id: string | null;
  name: string;
  location_type: string;
  district: string;
  state: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  operating_hours: string | null;
  languages: string[];
  is_verified: boolean;
  is_synthetic_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  case_id: string | null;
  channel: "in_app" | "email" | "sms";
  title: string;
  discreet_message: string;
  delivery_status: "delivered" | "queued" | "unavailable_unconfigured" | "failed";
  is_read: boolean;
  created_at: string;
}

export interface ComplaintItem {
  id: string;
  submitted_by: string | null;
  case_reference: string | null;
  complaint_type: string;
  subject: string;
  details: string;
  status: "open" | "in_review" | "resolved" | "closed";
  admin_resolution: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogItem {
  id: string;
  actor_user_id: string | null;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CaseAttachment {
  id: string;
  case_id: string;
  uploaded_by: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
}
