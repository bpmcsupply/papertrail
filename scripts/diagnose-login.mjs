// Reproduces the app's login + profile lookup OUTSIDE Next.js, using the same .env.local.
// Usage:  npm run diagnose        (prompts for email/password; nothing is saved; tokens and passwords are never printed)
import fs from "node:fs";
import readline from "node:readline";

function loadEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}
const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };
const url = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const claims = (t) => { try { return JSON.parse(Buffer.from(t.split(".")[1], "base64url").toString()); } catch { return null; } };
const say = (ok, msg) => console.log(`${ok === true ? "[ OK ]" : ok === false ? "[FAIL]" : "[INFO]"} ${msg}`);
function ask(q, hidden = false) {
  return new Promise((res) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); };
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); res(a); });
  });
}
async function rest(path, token, init = {}) {
  const r = await fetch(`${url}${path}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  let body = null; try { body = await r.json(); } catch { /* empty */ }
  return { status: r.status, body };
}

// 1. Environment / project
if (!url || !key) { say(false, "NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY missing from .env.local"); process.exit(1); }
const host = new URL(url).host, c = claims(key);
say(null, `Supabase host used by this app: ${host}   (compare with Dashboard > Project Settings > API)`);
const kind = key.startsWith("sb_publishable_") ? "publishable" : key.startsWith("sb_secret_") ? "SECRET" : c?.role ?? "unknown";
say(kind === "anon" || kind === "publishable", `Public key kind: ${kind}${kind === "service_role" || kind === "SECRET" ? "  <-- WRONG: a privileged key must never be in NEXT_PUBLIC_*" : ""}`);
if (c?.ref) say(host.startsWith(c.ref + "."), `Key's project ref (${c.ref}) ${host.startsWith(c.ref + ".") ? "matches" : "DOES NOT MATCH"} the URL host`);

// 2. Anonymous probe: is public.profiles reachable by the API at all?
const anon = await rest("/rest/v1/profiles?select=id&limit=1", key);
if (anon.status === 200) say(true, "anon probe: table reachable (0 rows expected because RLS hides profiles from anon)");
else say(false, `anon probe: HTTP ${anon.status} code=${anon.body?.code} msg=${anon.body?.message}${anon.body?.code === "42501" ? "  <-- MISSING GRANT (apply 004_table_grants.sql)" : ""}`);

// 3. Real sign-in
const email = env.DIAG_EMAIL || (await ask("Account email: "));
const password = env.DIAG_PASSWORD || (await ask("Password (hidden): ", true));
const login = await rest("/auth/v1/token?grant_type=password", key, { method: "POST", body: JSON.stringify({ email, password }) });
if (login.status !== 200) { say(false, `sign-in failed: HTTP ${login.status} ${login.body?.error_code ?? ""} ${login.body?.msg ?? login.body?.error_description ?? ""}`); process.exit(1); }
const token = login.body.access_token, uid = login.body.user.id, jc = claims(token);
say(true, `sign-in OK. auth user id = ${uid}; JWT role = ${jc?.role}; sub matches = ${jc?.sub === uid}`);

// 4. The app's profile query, as the signed-in user
const prof = await rest(`/rest/v1/profiles?select=id,role,is_active&id=eq.${uid}`, token);
const rows = Array.isArray(prof.body) ? prof.body.length : 0;
say(prof.status === 200 && rows === 1, `profiles query as user: HTTP ${prof.status}, rows=${rows}${prof.body?.code ? `, code=${prof.body.code}, msg=${prof.body.message}` : ""}`);
if (rows === 1) say(null, `row: role=${prof.body[0].role}, is_active=${prof.body[0].is_active}`);

// 5. Own-row RPC (migration 003)
const rpc = await rest("/rest/v1/rpc/get_my_profile", token, { method: "POST", body: "{}" });
say(null, `get_my_profile rpc: HTTP ${rpc.status}, rows=${Array.isArray(rpc.body) ? rpc.body.length : 0}${rpc.body?.code ? `, code=${rpc.body.code}` : ""}`);

// 6. Verdict
console.log("\n=== VERDICT ===");
if (prof.status === 200 && rows === 1) console.log("Database, grants, RLS and keys are fine for this user. The failure is inside the Next.js app: stale build/files, or session cookies. Restart with the latest code and send me the [auth:profile] log line.");
else if (prof.body?.code === "42501" || anon.body?.code === "42501") console.log("ROOT CAUSE: missing table privileges (GRANT) for the API roles. RLS is never reached. Apply supabase/migrations/004_table_grants.sql.");
else if (prof.body?.code === "42P17") console.log("ROOT CAUSE: RLS policy recursion on profiles. Run diagnostics Q4/Q5 and send me the output.");
else if (prof.status === 200 && rows === 0 && Array.isArray(rpc.body) && rpc.body.length === 1) console.log("ROOT CAUSE: the profiles SELECT policies hide the user's own row, but get_my_profile() can read it. Send me diagnostics Q4.");
else if (prof.status === 200 && rows === 0) console.log("No row for this auth user id is visible. Run diagnostics Q1 (profile_id must equal id) and Q6.");
else console.log("Unexpected result. Send me the lines above.");
