const tz = process.env.NEXT_PUBLIC_TIMEZONE ?? "Asia/Manila";
export const fmtDateTime = (s?: string | null) => (s ? new Date(s).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: tz }) : "—");
export const fmtDate = (s?: string | null) => (s ? new Date(s.length === 10 ? s + "T00:00:00" : s).toLocaleDateString("en-PH", { dateStyle: "medium" }) : "—");
