-- =====================================================================
-- PaperTrail Document Tracking System - Migration 001
-- Run in Supabase SQL Editor (or `supabase db push`).
-- Prereq: Supabase Dashboard > Auth > disable public sign-ups.
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------- ENUMS ----------
create type user_role as enum ('admin', 'user');
create type document_type as enum (
  'Incoming','Outgoing','Internal Memorandum','Purchase Request',
  'Purchase Order','Request for Quotation','Other Documents');
create type document_priority as enum ('Normal','Urgent','Confidential');
create type document_status as enum (
  'Received','Under Review','Forwarded','Pending','For Approval',
  'Approved','Returned','Completed','Archived');

-- ---------- GENERIC updated_at TRIGGER ----------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- DEPARTMENTS ----------
create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_departments_updated before update on departments
  for each row execute function set_updated_at();

-- ---------- PROFILES (1:1 with auth.users) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  username text unique,
  email text not null unique,
  role user_role not null default 'user',
  department_id uuid references departments(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_profiles_department on profiles(department_id);
create index idx_profiles_role on profiles(role);
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- ---------- RLS HELPER FUNCTIONS (security definer avoids policy recursion) ----------
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles
                 where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function my_department() returns uuid
language sql stable security definer set search_path = public as $$
  select department_id from profiles where id = auth.uid() and is_active;
$$;

create or replace function is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and is_active);
$$;

-- Auto-create profile on signup. ALWAYS 'user' role: never trust signup metadata.
-- Admin promotion happens only via a server action using the service role.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email, username)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          new.email,
          nullif(new.raw_user_meta_data->>'username',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Non-admins cannot change role / department / status / email via profile updates.
create or replace function guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.role <> old.role or new.department_id is distinct from old.department_id
       or new.is_active <> old.is_active or new.email <> old.email then
      raise exception 'Not authorized to change protected profile fields';
    end if;
  end if;
  return new;
end $$;
create trigger trg_profiles_guard before update on profiles
  for each row execute function guard_profile_update();

-- ---------- TRACKING NUMBER (PT-YYYY-00001, atomic, resets yearly) ----------
create table tracking_counters (
  year int primary key,
  last_seq int not null default 0
);
alter table tracking_counters enable row level security; -- no policies: internal only

create or replace function next_tracking_number() returns text
language plpgsql security definer set search_path = public as $$
declare y int := extract(year from now())::int; s int;
begin
  insert into tracking_counters(year, last_seq) values (y, 1)
  on conflict (year) do update set last_seq = tracking_counters.last_seq + 1
  returning last_seq into s;
  return 'PT-' || y || '-' || lpad(s::text, 5, '0');
end $$;

-- ---------- DOCUMENTS ----------
create table documents (
  id uuid primary key default gen_random_uuid(),
  tracking_number text not null unique,
  document_type document_type not null,
  reference_number text,
  subject text not null check (char_length(subject) between 1 and 500),
  sender text not null,
  receiving_office text,
  date_received date not null default current_date,
  description text,
  priority document_priority not null default 'Normal',
  status document_status not null default 'Received',
  assigned_department_id uuid references departments(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  remarks text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_docs_status on documents(status);
create index idx_docs_type on documents(document_type);
create index idx_docs_priority on documents(priority);
create index idx_docs_dept on documents(assigned_department_id);
create index idx_docs_assignee on documents(assigned_to);
create index idx_docs_date on documents(date_received desc);
create index idx_docs_reference on documents(reference_number);
create index idx_docs_subject_trgm on documents using gin (subject gin_trgm_ops);
create index idx_docs_sender_trgm on documents using gin (sender gin_trgm_ops);

create trigger trg_documents_updated before update on documents
  for each row execute function set_updated_at();

create or replace function documents_before_insert() returns trigger
language plpgsql as $$
begin
  new.tracking_number := next_tracking_number();  -- client value is ignored
  new.created_by := coalesce(auth.uid(), new.created_by);
  return new;
end $$;
create trigger trg_documents_bi before insert on documents
  for each row execute function documents_before_insert();

-- Non-admins may only change status, remarks, department, assignee (routing).
create or replace function guard_document_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.tracking_number <> old.tracking_number
       or new.document_type <> old.document_type
       or new.reference_number is distinct from old.reference_number
       or new.subject <> old.subject or new.sender <> old.sender
       or new.priority <> old.priority
       or new.date_received <> old.date_received
       or new.created_by is distinct from old.created_by then
      raise exception 'Not authorized to edit document details';
    end if;
  end if;
  return new;
end $$;
create trigger trg_documents_guard before update on documents
  for each row execute function guard_document_update();

-- ---------- DOCUMENT TRACKING (append-only) ----------
create table document_tracking (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  tracking_number text not null,
  previous_department_id uuid references departments(id) on delete set null,
  current_department_id uuid references departments(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  status document_status not null,
  received_at timestamptz not null default now(),
  forwarded_at timestamptz,
  remarks text,
  processed_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_track_doc on document_tracking(document_id, created_at desc);
create index idx_track_number on document_tracking(tracking_number);
create index idx_track_dept on document_tracking(current_department_id);

-- Permanent logs: block UPDATE; block DELETE except via parent document cascade.
create or replace function tracking_immutable() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'Tracking records are permanent and cannot be modified';
  end if;
  if tg_op = 'DELETE' and pg_trigger_depth() = 1 then
    raise exception 'Tracking records are permanent and cannot be deleted';
  end if;
  return old;
end $$;
create trigger trg_tracking_no_update before update on document_tracking
  for each row execute function tracking_immutable();
create trigger trg_tracking_no_delete before delete on document_tracking
  for each row execute function tracking_immutable();

-- ---------- NOTIFICATIONS ----------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  document_id uuid references documents(id) on delete cascade,
  title text not null,
  message text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_notif_user on notifications(user_id, is_read, created_at desc);

-- ---------- ACTIVITY LOGS ----------
create table activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
create index idx_activity_created on activity_logs(created_at desc);
create index idx_activity_user on activity_logs(user_id);
create index idx_activity_entity on activity_logs(entity_type, entity_id);

-- ---------- AUTOMATIC TRACKING + NOTIFICATION + AUDIT TRIGGERS ----------
create or replace function documents_after_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare changed boolean; dept_changed boolean; r record;
begin
  if tg_op = 'INSERT' then
    insert into document_tracking(document_id, tracking_number, previous_department_id,
      current_department_id, assigned_to, status, remarks, processed_by)
    values (new.id, new.tracking_number, null, new.assigned_department_id,
      new.assigned_to, new.status, new.remarks, auth.uid());
    insert into activity_logs(user_id, action, entity_type, entity_id, details)
    values (auth.uid(), 'document.created', 'document', new.id,
      jsonb_build_object('tracking_number', new.tracking_number, 'subject', new.subject));
  else
    dept_changed := new.assigned_department_id is distinct from old.assigned_department_id;
    changed := dept_changed or new.status <> old.status
               or new.assigned_to is distinct from old.assigned_to;
    if changed then
      insert into document_tracking(document_id, tracking_number, previous_department_id,
        current_department_id, assigned_to, status, forwarded_at, remarks, processed_by)
      values (new.id, new.tracking_number, old.assigned_department_id,
        new.assigned_department_id, new.assigned_to, new.status,
        case when dept_changed then now() end, new.remarks, auth.uid());
      insert into activity_logs(user_id, action, entity_type, entity_id, details)
      values (auth.uid(), 'document.routed', 'document', new.id,
        jsonb_build_object('tracking_number', new.tracking_number,
          'from_status', old.status, 'to_status', new.status));
    else
      insert into activity_logs(user_id, action, entity_type, entity_id, details)
      values (auth.uid(), 'document.updated', 'document', new.id,
        jsonb_build_object('tracking_number', new.tracking_number));
    end if;
  end if;

  -- Notify newly assigned person, or the whole department if no person is set.
  if tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to
     or new.assigned_department_id is distinct from old.assigned_department_id then
    if new.assigned_to is not null then
      insert into notifications(user_id, document_id, title, message)
      values (new.assigned_to, new.id, 'New document assigned',
              new.tracking_number || ': ' || new.subject);
    elsif new.assigned_department_id is not null then
      for r in select id from profiles
               where department_id = new.assigned_department_id and is_active and role = 'user'
      loop
        insert into notifications(user_id, document_id, title, message)
        values (r.id, new.id, 'New document for your department',
                new.tracking_number || ': ' || new.subject);
      end loop;
    end if;
  end if;
  return new;
end $$;
create trigger trg_documents_ai after insert on documents
  for each row execute function documents_after_write();
create trigger trg_documents_au after update on documents
  for each row execute function documents_after_write();

create or replace function documents_after_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into activity_logs(user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'document.deleted', 'document', old.id,
    jsonb_build_object('tracking_number', old.tracking_number, 'subject', old.subject));
  return old;
end $$;
create trigger trg_documents_ad after delete on documents
  for each row execute function documents_after_delete();

-- ---------- ROW LEVEL SECURITY ----------
alter table departments       enable row level security;
alter table profiles          enable row level security;
alter table documents         enable row level security;
alter table document_tracking enable row level security;
alter table notifications     enable row level security;
alter table activity_logs     enable row level security;

-- departments: any active user reads; admin manages
create policy dept_select on departments for select to authenticated
  using (is_active_user());
create policy dept_admin_all on departments for all to authenticated
  using (is_admin()) with check (is_admin());

-- profiles: self + same department peers (for assignment lists) + admin
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or is_admin()
         or (department_id is not null and department_id = my_department()));
create policy profiles_update_self on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_all on profiles for all to authenticated
  using (is_admin()) with check (is_admin());

-- documents: admin all; users see their department's or their own assignments
create policy docs_admin_all on documents for all to authenticated
  using (is_admin()) with check (is_admin());
create policy docs_user_select on documents for select to authenticated
  using (is_active_user() and (assigned_to = auth.uid()
         or (assigned_department_id is not null
             and assigned_department_id = my_department())));
create policy docs_user_update on documents for update to authenticated
  using (is_active_user() and (assigned_to = auth.uid()
         or (assigned_department_id is not null
             and assigned_department_id = my_department())))
  with check (is_active_user());  -- allows forwarding out of own dept; guard trigger limits fields

-- tracking: visible if the parent document is visible (RLS applies to subquery).
-- No insert/update/delete policies: rows are written only by the security-definer trigger.
create policy track_admin_select on document_tracking for select to authenticated
  using (is_admin());
create policy track_user_select on document_tracking for select to authenticated
  using (exists (select 1 from documents d where d.id = document_id));

-- notifications: own only (admin can read all)
create policy notif_select on notifications for select to authenticated
  using (user_id = auth.uid() or is_admin());
create policy notif_update_own on notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_delete_own on notifications for delete to authenticated
  using (user_id = auth.uid());

-- activity logs: admin reads; users may append their own entries (e.g., login/logout)
create policy logs_admin_select on activity_logs for select to authenticated
  using (is_admin());
create policy logs_insert_own on activity_logs for insert to authenticated
  with check (user_id = auth.uid());

-- ---------- REALTIME (optional: live notification badge) ----------
alter publication supabase_realtime add table notifications;

-- ---------- SEED: starter departments (edit freely) ----------
insert into departments (name, code) values
  ('Office of the Head', 'OH'),
  ('Records Section', 'REC'),
  ('Administrative Services', 'ADM'),
  ('Finance / Accounting', 'FIN'),
  ('Supply / Procurement', 'SUP')
on conflict do nothing;

-- ---------- FIRST ADMIN ----------
-- 1) Create a user in Supabase Dashboard > Authentication > Users.
-- 2) Then promote them (run once):
--    update profiles set role = 'admin' where email = 'you@example.com';
