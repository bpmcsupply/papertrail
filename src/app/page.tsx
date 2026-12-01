import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
export default async function Home() {
  const p = await getProfile();
  redirect(!p ? "/login" : p.role === "admin" ? "/admin/dashboard" : "/dashboard");
}
