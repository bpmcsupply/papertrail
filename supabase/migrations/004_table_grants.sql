-- Migration 004: explicit table privileges for the Data API roles (idempotent).
-- APPLY ONLY IF diagnostics show missing grants: `npm run diagnose` reports 42501 / "permission denied",
-- or login_diagnostics.sql Q2 shows no SELECT for 'authenticated' on public.profiles.
-- Why it matters: Postgres checks table GRANTs BEFORE row-level security. Without the grant, RLS is never reached
-- and every query fails with 42501 regardless of how correct the policies are.
-- This does NOT widen row access: RLS policies still decide which rows each user can see or change. anon gets nothing.

grant usage on schema public to anon, authenticated, service_role;

grant select, update                   on profiles          to authenticated;
grant select, insert, update, delete   on departments       to authenticated;
grant select, insert, update, delete   on documents         to authenticated;
grant select                           on document_tracking to authenticated;  -- rows are written only by SECURITY DEFINER triggers
grant select, update, delete           on notifications     to authenticated;
grant select, insert                   on activity_logs     to authenticated;

grant all on all tables    in schema public to service_role;   -- server-only admin client (bypasses RLS by design)
grant all on all sequences in schema public to service_role;
