-- Migration 002
-- 1) Create profiles for auth users that existed BEFORE the signup trigger (fixes "account deactivated" login error)
insert into profiles (id, full_name, email)
select u.id, coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email,'@',1)), u.email
from auth.users u
where not exists (select 1 from profiles p where p.id = u.id);

-- 2) Let users see the NAMES of people appearing on documents/tracking they are allowed to see
--    (RLS on documents/document_tracking still applies inside these subqueries).
drop policy if exists profiles_select_related on profiles;
create policy profiles_select_related on profiles for select to authenticated using (
  exists (select 1 from document_tracking t where t.processed_by = profiles.id or t.assigned_to = profiles.id)
  or exists (select 1 from documents d where d.assigned_to = profiles.id)
);

-- 3) Make sure the account is active, then promote YOUR admin (edit the email):
-- update profiles set role = 'admin', is_active = true where email = 'you@example.com';
-- Diagnose: select id, email, role, is_active from profiles;
