-- Migration 003
-- 1) Narrow helper: returns ONLY the caller's own profile (auth.uid()). Grants nothing extra:
--    it cannot return anyone else's row and is not callable by anon.
create or replace function get_my_profile() returns setof profiles
language sql stable security definer set search_path = public as $$
  select * from profiles where id = auth.uid();
$$;
revoke all on function get_my_profile() from public, anon;
grant execute on function get_my_profile() to authenticated;

-- 2) Dashboard statistics. SECURITY INVOKER (default): RLS applies, so admins see everything
--    and regular users only see counts for documents they are allowed to access.
create or replace function dashboard_stats() returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'total',    (select count(*) from documents),
    'incoming', (select count(*) from documents where document_type = 'Incoming'),
    'outgoing', (select count(*) from documents where document_type = 'Outgoing'),
    'by_status', coalesce((select jsonb_object_agg(s.status, s.c)
                           from (select status::text as status, count(*) as c from documents group by status) s), '{}'::jsonb),
    'by_department', coalesce((select jsonb_agg(jsonb_build_object('name', coalesce(d.name, 'Unassigned'), 'count', g.c) order by g.c desc)
                               from (select assigned_department_id, count(*) as c from documents group by assigned_department_id) g
                               left join departments d on d.id = g.assigned_department_id), '[]'::jsonb)
  );
$$;
revoke all on function dashboard_stats() from public, anon;
grant execute on function dashboard_stats() to authenticated;

-- 3) DIAGNOSTIC (run manually, replace <UID> with your auth user id). Tests RLS exactly as the app's session would:
-- begin;
--   set local role authenticated;
--   select set_config('request.jwt.claims', json_build_object('sub','<UID>','role','authenticated')::text, true);
--   select id, role, is_active from profiles where id = '<UID>';
-- rollback;
