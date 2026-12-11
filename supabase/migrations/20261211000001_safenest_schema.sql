-- ============================================================================
-- SAFENEST — Migration 001: Complete Relational Schema (19 Core Tables + Files)
-- PostgreSQL 15+ / Supabase Compatible
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger for automatic updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. users (application profile synced with auth.users; never stores passwords)
-- ----------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. user_roles (separate authorization table; never trust user_metadata)
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (
    role in (
      'victim',
      'coordinator',
      'professional',
      'admin',
      'emergency_admin'
    )
  ),
  assigned_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- ----------------------------------------------------------------------------
-- 3. victim_profiles (separated from sensitive case details)
-- ----------------------------------------------------------------------------
create table if not exists public.victim_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  district text,
  state text default 'Karnataka',
  safe_contact_method text not null default 'in_app' check (
    safe_contact_method in ('in_app', 'email', 'phone', 'sms', 'none')
  ),
  safe_contact_value text,
  safe_contact_time text,
  allow_email_notifications boolean not null default false,
  allow_sms_notifications boolean not null default false,
  discreet_notification_text boolean not null default true,
  data_retention_days integer not null default 180 check (data_retention_days between 30 and 1825),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. organizations (verified NGOs, shelters, legal-aid bodies, hospitals)
-- ----------------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  org_type text not null check (
    org_type in ('ngo', 'shelter', 'legal_aid', 'hospital', 'counselling_center', 'child_protection', 'elder_care')
  ),
  registration_number text,
  district text not null,
  state text not null default 'Karnataka',
  address text,
  contact_phone text,
  contact_email text,
  website text,
  services text[] not null default '{}',
  languages text[] not null default '{en,hi}',
  is_verified boolean not null default false,
  is_synthetic_demo boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. professional_profiles
-- ----------------------------------------------------------------------------
create table if not exists public.professional_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  full_name text not null,
  category text not null check (
    category in ('lawyer', 'counsellor', 'doctor', 'social_worker', 'ngo_representative', 'shelter_representative')
  ),
  qualifications text not null,
  licence_number text,
  organization_name text,
  experience_years integer not null default 0 check (experience_years >= 0 and experience_years <= 70),
  service_districts text[] not null default '{}',
  languages text[] not null default '{en}',
  specializations text[] not null default '{}',
  availability_status text not null default 'available' check (
    availability_status in ('available', 'limited', 'unavailable')
  ),
  availability_notes text,
  contact_email text not null,
  contact_phone text,
  verification_status text not null default 'pending' check (
    verification_status in ('pending', 'under_review', 'verified', 'rejected', 'suspended')
  ),
  is_synthetic_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. professional_verifications (admin credential verification audit trail)
-- ----------------------------------------------------------------------------
create table if not exists public.professional_verifications (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  submitted_credentials jsonb not null default '{}'::jsonb,
  status text not null check (
    status in ('pending', 'under_review', 'verified', 'rejected', 'suspended')
  ),
  reviewed_by uuid references public.users(id) on delete set null,
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. support_requests (initial 5-step intake — supports anonymous enquiries)
-- ----------------------------------------------------------------------------
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  access_pin_hash text,
  requester_user_id uuid references public.users(id) on delete set null,
  is_anonymous boolean not null default false,
  is_third_party_report boolean not null default false,
  third_party_relationship text,
  information_basis text check (information_basis in ('firsthand', 'suspected', null)),
  abuse_types text[] not null,
  support_needed text[] not null,
  urgency text not null check (
    urgency in ('immediate_danger', 'urgent', 'non_emergency', 'information_only')
  ),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  district text not null,
  safe_contact_method text not null check (
    safe_contact_method in ('in_app', 'email', 'phone', 'sms', 'none')
  ),
  safe_contact_value text,
  safe_contact_time text,
  description text,
  ai_suggested_categories text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. cases (active coordinated case separated from public profile data)
-- ----------------------------------------------------------------------------
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.support_requests(id) on delete cascade,
  case_reference text not null unique,
  victim_user_id uuid references public.users(id) on delete set null,
  assigned_coordinator_id uuid references public.users(id) on delete set null,
  status text not null default 'submitted' check (
    status in (
      'submitted',
      'awaiting_coordinator_review',
      'under_review',
      'professional_matching',
      'awaiting_professional_acceptance',
      'professional_assigned',
      'contact_requested',
      'support_in_progress',
      'referral_completed',
      'closed_by_user',
      'unable_to_connect',
      'escalated'
    )
  ),
  urgency text not null check (
    urgency in ('immediate_danger', 'urgent', 'non_emergency', 'information_only')
  ),
  primary_category text not null,
  scenario_code text not null default 'G',
  restricted_safeguarding boolean not null default false,
  external_responder_partner text,
  external_responder_accepted boolean not null default false,
  external_responder_recorded_by uuid references public.users(id) on delete set null,
  external_responder_recorded_at timestamptz,
  overdue_escalated_at timestamptz,
  victim_confirmed_continuation boolean,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. case_assignments (coordinator & supervisor assignment history)
-- ----------------------------------------------------------------------------
create table if not exists public.case_assignments (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  coordinator_id uuid not null references public.users(id) on delete cascade,
  assigned_by uuid references public.users(id) on delete set null,
  active boolean not null default true,
  assigned_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 10. case_status_history (immutable timeline of status transitions)
-- ----------------------------------------------------------------------------
create table if not exists public.case_status_history (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.users(id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 11. coordinator_notes (internal coordinator/admin notes — never public)
-- ----------------------------------------------------------------------------
create table if not exists public.coordinator_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  note text not null,
  is_safeguarding_alert boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 12. referrals (human-reviewed professional referrals + accept/decline)
-- ----------------------------------------------------------------------------
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  referred_by uuid not null references public.users(id) on delete cascade,
  match_score integer not null default 0,
  match_reasons text[] not null default '{}',
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'declined', 'expired', 'completed', 'cancelled')
  ),
  coordinator_brief text,
  professional_response_note text,
  progress_notes text,
  response_due_at timestamptz not null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 13. messages (strictly authorized human communication per case)
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  sender_role text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 14. consent_records (informed consent + withdrawal tracking)
-- ----------------------------------------------------------------------------
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.support_requests(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  consent_version text not null default '1.0',
  data_collection_accepted boolean not null,
  confidentiality_limits_acknowledged boolean not null,
  safe_contact_authorized boolean not null,
  withdrawn_at timestamptz,
  withdrawal_reason text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 15. helplines (verified Indian emergency & support helplines)
-- ----------------------------------------------------------------------------
create table if not exists public.helplines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  number text not null,
  category text not null check (
    category in ('emergency', 'women', 'child', 'cybercrime', 'legal_aid', 'elder', 'mental_health')
  ),
  service_description text not null,
  operating_hours text not null,
  applicable_location text not null,
  official_website text,
  official_source text not null,
  last_verified_date date not null,
  is_active boolean not null default true,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 16. support_locations (verified shelters, One Stop Centres, legal clinics)
-- ----------------------------------------------------------------------------
create table if not exists public.support_locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  name text not null,
  location_type text not null check (
    location_type in ('shelter', 'ngo', 'one_stop_centre', 'legal_aid', 'hospital', 'counselling')
  ),
  district text not null,
  state text not null default 'Karnataka',
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  phone text,
  operating_hours text,
  languages text[] not null default '{en,hi}',
  is_verified boolean not null default true,
  is_synthetic_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 17. notifications (discreet alerts — never expose sensitive case previews)
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  case_id uuid references public.cases(id) on delete cascade,
  channel text not null default 'in_app' check (channel in ('in_app', 'email', 'sms')),
  title text not null,
  discreet_message text not null,
  delivery_status text not null default 'delivered' check (
    delivery_status in ('delivered', 'queued', 'unavailable_unconfigured', 'failed')
  ),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 18. complaints (feedback & formal complaints handled by admins)
-- ----------------------------------------------------------------------------
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references public.users(id) on delete set null,
  case_reference text,
  complaint_type text not null check (
    complaint_type in ('feedback', 'service_delay', 'professional_conduct', 'privacy_concern', 'technical_issue')
  ),
  subject text not null,
  details text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'closed')),
  admin_resolution text,
  resolved_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 19. audit_logs (append-only security & accountability log; zero PII)
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.users(id) on delete set null,
  actor_role text not null,
  action text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Optional private case attachment metadata (references Supabase Storage object)
create table if not exists public.case_attachments (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  uploaded_by uuid not null references public.users(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Performance Indexes (FK columns & RLS predicates per Postgres Best Practices)
-- ----------------------------------------------------------------------------
create index if not exists idx_user_roles_user_id on public.user_roles (user_id);
create index if not exists idx_user_roles_role on public.user_roles (role);
create index if not exists idx_victim_profiles_user_id on public.victim_profiles (user_id);
create index if not exists idx_professional_profiles_user_id on public.professional_profiles (user_id);
create index if not exists idx_professional_profiles_verified_cat on public.professional_profiles (verification_status, category, availability_status);
create index if not exists idx_professional_verifications_prof_id on public.professional_verifications (professional_id);
create index if not exists idx_support_requests_requester on public.support_requests (requester_user_id);
create index if not exists idx_support_requests_ref on public.support_requests (reference_code);
create index if not exists idx_cases_victim_user_id on public.cases (victim_user_id);
create index if not exists idx_cases_coordinator_id on public.cases (assigned_coordinator_id);
create index if not exists idx_cases_status_urgency on public.cases (status, urgency, created_at desc);
create index if not exists idx_case_assignments_case_id on public.case_assignments (case_id);
create index if not exists idx_case_status_history_case_id on public.case_status_history (case_id, created_at desc);
create index if not exists idx_coordinator_notes_case_id on public.coordinator_notes (case_id, created_at desc);
create index if not exists idx_referrals_case_id on public.referrals (case_id);
create index if not exists idx_referrals_prof_status on public.referrals (professional_id, status);
create index if not exists idx_referrals_due on public.referrals (status, response_due_at) where status = 'pending';
create index if not exists idx_messages_case_id on public.messages (case_id, created_at asc);
create index if not exists idx_consent_records_request_id on public.consent_records (request_id);
create index if not exists idx_support_locations_district on public.support_locations (district, location_type);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);
create index if not exists idx_complaints_status on public.complaints (status, created_at desc);
create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_case_attachments_case_id on public.case_attachments (case_id);

-- Updated-at triggers
create trigger trg_users_updated_at before update on public.users for each row execute function public.set_updated_at();
create trigger trg_victim_profiles_updated_at before update on public.victim_profiles for each row execute function public.set_updated_at();
create trigger trg_organizations_updated_at before update on public.organizations for each row execute function public.set_updated_at();
create trigger trg_professional_profiles_updated_at before update on public.professional_profiles for each row execute function public.set_updated_at();
create trigger trg_cases_updated_at before update on public.cases for each row execute function public.set_updated_at();
create trigger trg_referrals_updated_at before update on public.referrals for each row execute function public.set_updated_at();
create trigger trg_helplines_updated_at before update on public.helplines for each row execute function public.set_updated_at();
create trigger trg_support_locations_updated_at before update on public.support_locations for each row execute function public.set_updated_at();
create trigger trg_complaints_updated_at before update on public.complaints for each row execute function public.set_updated_at();
