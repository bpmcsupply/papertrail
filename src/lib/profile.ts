import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/lib/types";

type ProfileRow = Omit<Profile, "department">;
export type ProfileLookup =
  | { status: "ok"; profile: ProfileRow }
  | { status: "missing"; hint: string }
  | { status: "error"; code: string; hint: string };

function claims(token?: string | null): Record<string, unknown> | null {
  try { const part = token?.split(".")[1]; return part ? JSON.parse(Buffer.from(part, "base64url").toString()) : null; } catch { return null; }
}
/** Non-secret facts about the configured project/key (host + key kind only). */
function envInfo() {
  let host = "unset"; try { host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host; } catch { /* keep "unset" */ }
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const c = claims(key);
  const keyKind = key.startsWith("sb_publishable_") ? "publishable" : key.startsWith("sb_secret_") ? "SECRET-KEY-IN-PUBLIC-VAR" :
    c?.role === "anon" ? "anon" : c?.role === "service_role" ? "SERVICE-ROLE-IN-PUBLIC-VAR" : key ? "unknown" : "unset";
  const keyRef = typeof c?.ref === "string" ? c.ref : null; // project ref embedded in legacy JWT keys
  return { host, keyKind, projectRefMatchesUrl: keyRef ? host.startsWith(keyRef + ".") : "n/a" };
}
function explain(code: string | null, rows: number, authenticated: boolean): string {
  if (code === "42501") return "Permission denied on public.profiles: the 'authenticated' database role has no table privilege (missing GRANT). RLS is never reached. See supabase/migrations/004_table_grants.sql.";
  if (code === "42P17") return "RLS policy recursion on public.profiles. Run supabase/diagnostics/login_diagnostics.sql (Q4).";
  if (code === "42P01" || code === "PGRST205") return "public.profiles is not visible to the API: wrong Supabase project, or the schema cache is stale.";
  if (code) return `Database error ${code} while reading public.profiles.`;
  if (!authenticated) return "The query reached the database without an authenticated session (JWT role is not 'authenticated' or its subject differs from the user). The session is not being attached to the Supabase client.";
  if (rows === 0) return "Authenticated query ran but returned 0 rows: RLS hides the row, or profiles.id differs from the auth user id.";
  return "Unknown.";
}

/** Reads the caller's own profile. Table first (RLS), then the own-row-only RPC. Never throws; logs diagnostics (no tokens/keys/passwords). */
export async function loadProfile(sb: SupabaseClient, userId: string, ctx: string): Promise<ProfileLookup> {
  const { data: s } = await sb.auth.getSession();
  const jwt = claims(s.session?.access_token);
  const authenticated = jwt?.role === "authenticated" && jwt?.sub === userId;
  const direct = await sb.from("profiles").select("*").eq("id", userId).limit(1);
  let rpc: { data: unknown[] | null; error: { code?: string; message: string } | null } | null = null;
  let found = (direct.data?.[0] ?? null) as ProfileRow | null;
  if (!found) { rpc = await sb.rpc("get_my_profile"); found = (rpc.data?.[0] ?? null) as ProfileRow | null; }

  const code = direct.error?.code ?? null;
  const hint = explain(code, direct.data?.length ?? 0, authenticated);
  const result: ProfileLookup = found ? { status: "ok", profile: found }
    : direct.error ? { status: "error", code: code ?? "unknown", hint } : { status: "missing", hint };
  if (result.status !== "ok" || process.env.AUTH_DEBUG === "1") {
    console[result.status === "ok" ? "info" : "error"]("[auth:profile]", JSON.stringify({
      ctx, userId, result: result.status, hint: result.status === "ok" ? null : hint, ...envInfo(),
      session: { present: !!s.session, jwtRole: jwt?.role ?? null, jwtSubMatchesUser: jwt?.sub === userId },
      tableQuery: { rows: direct.data?.length ?? 0, code, message: direct.error?.message ?? null },
      rpcQuery: rpc ? { rows: rpc.data?.length ?? 0, code: rpc.error?.code ?? null, message: rpc.error?.message ?? null } : "skipped",
    }));
  }
  return result;
}
