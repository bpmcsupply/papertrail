"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/auth";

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
  const { data: p } = await supabase.from("profiles").select("role,is_active").eq("id", user!.id).single();
  if (!p) { await supabase.auth.signOut(); return { error: "No profile found for this account. Ask the administrator to run migration 002 in Supabase." }; }
  if (!p.is_active) { await supabase.auth.signOut(); return { error: "Your account is deactivated. Contact the administrator." }; }
  await logActivity(user!.id, "auth.login", "profile", user!.id);
  redirect(p.role === "admin" ? "/admin/dashboard" : "/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) await logActivity(user.id, "auth.logout", "profile", user.id);
  await supabase.auth.signOut();
  redirect("/login");
}
