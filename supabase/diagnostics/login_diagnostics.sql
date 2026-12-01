-- Read-only diagnostics. Run each query separately in the Supabase SQL Editor and send me the OUTPUT of Q2, Q4, Q5, Q6.

-- Q1  Does every auth user have exactly one matching profile? (profile_id must equal id)
select u.id, u.email, u.banned_until, p.id as profile_id, p.role, p.is_active
from auth.users u left join public.profiles p on p.id = u.id order by u.created_at;

-- Q2  Table privileges for the API roles. 'authenticated' MUST have SELECT on profiles.
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon','authenticated','service_role')
group by 1, 2 order by 1, 2;

-- Q3  RLS flags and table owners
select relname, relrowsecurity as rls_on, relforcerowsecurity as rls_forced, pg_get_userbyid(relowner) as owner
from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1;

-- Q4  All policies on profiles (expect profiles_select, profiles_update_self, profiles_admin_all, profiles_select_related)
select policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'public' and tablename = 'profiles';

-- Q5  Helper function owners must bypass RLS, otherwise is_admin() recurses into profiles
select p.proname, pg_get_userbyid(p.proowner) as owner, r.rolbypassrls, p.prosecdef as security_definer
from pg_proc p join pg_roles r on r.oid = p.proowner
where p.pronamespace = 'public'::regnamespace and p.proname in ('is_admin','my_department','is_active_user','get_my_profile');

-- Q6  Reproduce the app's query exactly as the signed-in user (replace <UID> with YOUR auth user id from Q1).
--     Read-only; rolls back.
begin;
  set local role authenticated;
  select set_config('request.jwt.claims', json_build_object('sub', '<UID>', 'role', 'authenticated')::text, true);
  select id, role, is_active from public.profiles where id = '<UID>';
rollback;
-- Interpretation: "permission denied for table profiles" => missing GRANT (migration 004).
--                 "infinite recursion detected in policy" => policy/function-owner problem (Q4/Q5).
--                 1 row => database side is fine; the problem is the app's session (run `npm run diagnose`).
--                 0 rows => RLS hides the row or the ids differ (compare with Q1).
