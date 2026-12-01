import { createClient } from "@/lib/supabase/server";
import type { Department } from "@/lib/types";
import { DepartmentsClient } from "./departments-client";

export default async function DepartmentsPage() {
  const sb = await createClient();
  const { data } = await sb.from("departments").select("*").order("name");
  return <DepartmentsClient departments={(data ?? []) as Department[]} />;
}
