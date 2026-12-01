"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/auth";
import { loadProfile } from "@/lib/profile";

export type LoginState = { error?: string };
const schema = z.object({ identifier: z.string().trim().min(1, "Enter your email or username").max(254), password: z.string().min(1, "Enter your password").max(72) });

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  let email = parsed.data.identifier.toLowerCase();
  if (!email.includes("@")) { // sign in by username: resolve to email on the server only
    const { data } = await createAdminClient().from("profiles").select("email").eq("username", email).maybeSingle();
    if (!data) return { error: "Invalid credentials." };
    email = data.email;
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });
  if (error) return { error: "Invalid credentials." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign-in succeeded but no session could be established. Check cookie/URL settings." };
  const res = await loadProfile(supabase, user.id, "login");
  if (res.status !== "ok") {
    await supabase.auth.signOut();
    const detail = process.env.NODE_ENV !== "production" || process.env.AUTH_DEBUG === "1" ? ` ${res.hint}` : ""; // internals only in dev/debug
    const code = res.status === "error" ? ` (database error ${res.code})` : "";
    return { error: `Could not load your profile${code}.${detail} See the server log entry [auth:profile].` };
  }
  const p = res.profile;
  if (!p.is_active) { await supabase.auth.signOut(); return { error: "Your account is deactivated. Contact the administrator." }; }
  await logActivity(user.id, "auth.login", "profile", user.id);
  redirect(p.role === "admin" ? "/admin/dashboard" : "/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) await logActivity(user.id, "auth.logout", "profile", user.id);
  await supabase.auth.signOut();
  redirect("/login");
}
