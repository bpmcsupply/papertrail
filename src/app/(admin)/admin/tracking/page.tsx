import { TrackingLookup } from "@/components/documents/tracking-lookup";
import type { SP } from "@/lib/documents";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return <TrackingLookup path="/admin/tracking" detailBase="/admin/documents" sp={await searchParams} />;
}
