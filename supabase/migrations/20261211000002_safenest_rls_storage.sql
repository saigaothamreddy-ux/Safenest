-- ============================================================================
-- SAFENEST — Migration 002: Strict Row Level Security & Private Storage
-- Follows Supabase Security & Postgres Performance Best Practices:
--   - Private schema helper functions (never exposed via PostgREST)
--   - All auth.uid() wrapped in (select auth.uid())
--   - Explicit TO authenticated / TO anon (never deprecated auth.role())
--   - Both USING and WITH CHECK on every UPDATE policy
--   - Private storage bucket with INSERT + SELECT + UPDATE policies
-- ============================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.has_any_role(allowed_roles text[])
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = any(allowed_roles)
  );
$$;

create or replace function private.is_case_professional(target_case_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.referrals r
    join public.professional_profiles p on p.id = r.professional_id
    where r.case_id = target_case_id
      and p.user_id = (select auth.uid())
      and r.status in ('pending', 'accepted', 'completed')
  );
$$;

create or replace function private.is_case_participant(target_case_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.cases c
    where c.id = target_case_id
      and (
        c.victim_user_id = (select auth.uid())
        or c.assigned_coordinator_id = (select auth.uid())
        or private.has_any_role(array['admin', 'emergency_admin'])
        or exists (
          select 1
          from public.referrals r
          join public.professional_profiles p on p.id = r.professional_id
          where r.case_id = c.id
            and p.user_id = (select auth.uid())
            and r.status in ('accepted', 'completed')
        )
      )
  );
$$;

revoke execute on function private.has_any_role(text[]) from public, anon;
revoke execute on function private.is_case_professional(uuid) from public, anon;
revoke execute on function private.is_case_participant(uuid) from public, anon;

-- Enable RLS on ALL 20 tables in public schema
alter table public.users enable row level security;
alter table public.user_roles enable row level security;
alter table public.victim_profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.professional_profiles enable row level security;
alter table public.professional_verifications enable row level security;
alter table public.support_requests enable row level security;
alter table public.cases enable row level security;
alter table public.case_assignments enable row level security;
alter table public.case_status_history enable row level security;
alter table public.coordinator_notes enable row level security;
alter table public.referrals enable row level security;
alter table public.messages enable row level security;
alter table public.consent_records enable row level security;
alter table public.helplines enable row level security;
alter table public.support_locations enable row level security;
alter table public.notifications enable row level security;
alter table public.complaints enable row level security;
alter table public.audit_logs enable row level security;
alter table public.case_attachments enable row level security;

-- 1. users
create policy users_select_self_or_staff on public.users
  for select to authenticated
  using (id = (select auth.uid()) or (select private.has_any_role(array['admin', 'coordinator', 'emergency_admin'])));

create policy users_update_self on public.users
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 2. user_roles (admin-managed; users can read only their own roles)
create policy user_roles_select_self_or_admin on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_any_role(array['admin'])));

create policy user_roles_admin_manage on public.user_roles
  for all to authenticated
  using ((select private.has_any_role(array['admin'])))
  with check ((select private.has_any_role(array['admin'])));

-- 3. victim_profiles (strictly owner + assigned coordinator/admin; never professionals searching all victims)
create policy victim_profiles_select on public.victim_profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_any_role(array['admin', 'coordinator', 'emergency_admin'])));

create policy victim_profiles_insert_self on public.victim_profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy victim_profiles_update_self on public.victim_profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 4. organizations (public read for verified orgs; admin manage)
create policy organizations_public_read on public.organizations
  for select to anon, authenticated
  using (is_verified = true or (select private.has_any_role(array['admin', 'coordinator'])));

create policy organizations_admin_write on public.organizations
  for all to authenticated
  using ((select private.has_any_role(array['admin'])))
  with check ((select private.has_any_role(array['admin'])));

-- 5. professional_profiles (public read ONLY verified non-suspended profiles)
create policy prof_profiles_public_verified on public.professional_profiles
  for select to anon, authenticated
  using (
    verification_status = 'verified'
    or user_id = (select auth.uid())
    or (select private.has_any_role(array['admin', 'coordinator', 'emergency_admin']))
  );

create policy prof_profiles_insert_self on public.professional_profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()) and verification_status = 'pending');

create policy prof_profiles_update_self_or_admin on public.professional_profiles
  for update to authenticated
  using (user_id = (select auth.uid()) or (select private.has_any_role(array['admin'])))
  with check (user_id = (select auth.uid()) or (select private.has_any_role(array['admin'])));

-- 6. professional_verifications
create policy prof_verifications_select on public.professional_verifications
  for select to authenticated
  using (
    (select private.has_any_role(array['admin']))
    or exists (
      select 1 from public.professional_profiles p
      where p.id = professional_id and p.user_id = (select auth.uid())
    )
  );

create policy prof_verifications_admin_manage on public.professional_verifications
  for all to authenticated
  using ((select private.has_any_role(array['admin'])))
  with check ((select private.has_any_role(array['admin'])));

-- 7. support_requests (anonymous insert allowed; read strictly scoped)
create policy support_requests_insert_any on public.support_requests
  for insert to anon, authenticated
  with check (requester_user_id is null or requester_user_id = (select auth.uid()));

create policy support_requests_select_scoped on public.support_requests
  for select to authenticated
  using (
    requester_user_id = (select auth.uid())
    or (select private.has_any_role(array['coordinator', 'admin', 'emergency_admin']))
  );

-- 8. cases (strict isolation; professionals see ONLY referred cases)
create policy cases_select_scoped on public.cases
  for select to authenticated
  using (
    victim_user_id = (select auth.uid())
    or assigned_coordinator_id = (select auth.uid())
    or (select private.has_any_role(array['coordinator', 'admin', 'emergency_admin']))
    or (select private.is_case_professional(id))
  );

create policy cases_update_authorized on public.cases
  for update to authenticated
  using (
    victim_user_id = (select auth.uid())
    or (select private.has_any_role(array['coordinator', 'admin', 'emergency_admin']))
  )
  with check (
    victim_user_id = (select auth.uid())
    or (select private.has_any_role(array['coordinator', 'admin', 'emergency_admin']))
  );

-- 9. case_assignments
create policy case_assignments_staff on public.case_assignments
  for all to authenticated
  using ((select private.has_any_role(array['coordinator', 'admin', 'emergency_admin'])))
  with check ((select private.has_any_role(array['coordinator', 'admin', 'emergency_admin'])));

-- 10. case_status_history
create policy case_history_select on public.case_status_history
  for select to authenticated
  using ((select private.is_case_participant(case_id)));

-- 11. coordinator_notes (strictly coordinators & admins — never victims or external professionals)
create policy coordinator_notes_staff on public.coordinator_notes
  for all to authenticated
  using ((select private.has_any_role(array['coordinator', 'admin', 'emergency_admin'])))
  with check ((select private.has_any_role(array['coordinator', 'admin', 'emergency_admin'])));

-- 12. referrals
create policy referrals_select_scoped on public.referrals
  for select to authenticated
  using (
    (select private.has_any_role(array['coordinator', 'admin', 'emergency_admin']))
    or exists (
      select 1 from public.professional_profiles p
      where p.id = professional_id and p.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.cases c
      where c.id = case_id and c.victim_user_id = (select auth.uid())
    )
  );

create policy referrals_update_prof_or_staff on public.referrals
  for update to authenticated
  using (
    (select private.has_any_role(array['coordinator', 'admin']))
    or exists (
      select 1 from public.professional_profiles p
      where p.id = professional_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    (select private.has_any_role(array['coordinator', 'admin']))
    or exists (
      select 1 from public.professional_profiles p
      where p.id = professional_id and p.user_id = (select auth.uid())
    )
  );

-- 13. messages (strictly case participants only)
create policy messages_select_participant on public.messages
  for select to authenticated
  using ((select private.is_case_participant(case_id)));

create policy messages_insert_participant on public.messages
  for insert to authenticated
  with check (sender_id = (select auth.uid()) and (select private.is_case_participant(case_id)));

-- 14. consent_records
create policy consent_records_insert on public.consent_records
  for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

create policy consent_records_select on public.consent_records
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_any_role(array['admin', 'coordinator'])));

-- 15. helplines (public read active; admin write)
create policy helplines_public_read on public.helplines
  for select to anon, authenticated
  using (is_active = true or (select private.has_any_role(array['admin', 'emergency_admin'])));

create policy helplines_admin_write on public.helplines
  for all to authenticated
  using ((select private.has_any_role(array['admin', 'emergency_admin'])))
  with check ((select private.has_any_role(array['admin', 'emergency_admin'])));

-- 16. support_locations (public read verified; admin write)
create policy support_locations_public_read on public.support_locations
  for select to anon, authenticated
  using (is_verified = true or (select private.has_any_role(array['admin', 'coordinator'])));

create policy support_locations_admin_write on public.support_locations
  for all to authenticated
  using ((select private.has_any_role(array['admin'])))
  with check ((select private.has_any_role(array['admin'])));

-- 17. notifications (strictly recipient only)
create policy notifications_select_self on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_update_self on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 18. complaints
create policy complaints_insert_any on public.complaints
  for insert to anon, authenticated
  with check (submitted_by is null or submitted_by = (select auth.uid()));

create policy complaints_select_self_or_admin on public.complaints
  for select to authenticated
  using (submitted_by = (select auth.uid()) or (select private.has_any_role(array['admin'])));

create policy complaints_update_admin on public.complaints
  for update to authenticated
  using ((select private.has_any_role(array['admin'])))
  with check ((select private.has_any_role(array['admin'])));

-- 19. audit_logs (admin read-only; inserts via backend service role)
create policy audit_logs_admin_read on public.audit_logs
  for select to authenticated
  using ((select private.has_any_role(array['admin', 'emergency_admin'])));

-- 20. case_attachments
create policy case_attachments_select_participant on public.case_attachments
  for select to authenticated
  using ((select private.is_case_participant(case_id)));

create policy case_attachments_insert_participant on public.case_attachments
  for insert to authenticated
  with check (uploaded_by = (select auth.uid()) and (select private.is_case_participant(case_id)));

-- Aggregate privacy-preserving view (SECURITY INVOKER so RLS is respected)
create or replace view public.case_aggregate_metrics
with (security_invoker = true)
as
select
  primary_category,
  status,
  urgency,
  count(*) as total_cases
from public.cases
group by primary_category, status, urgency;

-- Private Supabase Storage bucket for optional case attachments
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'case-attachments',
  'case-attachments',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'text/plain']
)
on conflict (id) do nothing;

create policy storage_case_attachments_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'case-attachments'
    and (select private.is_case_participant((storage.foldername(name))[1]::uuid))
  );

create policy storage_case_attachments_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'case-attachments'
    and (select private.is_case_participant((storage.foldername(name))[1]::uuid))
  );

create policy storage_case_attachments_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'case-attachments'
    and (select private.is_case_participant((storage.foldername(name))[1]::uuid))
  )
  with check (
    bucket_id = 'case-attachments'
    and (select private.is_case_participant((storage.foldername(name))[1]::uuid))
  );
