import { TrackingLookup } from "@/components/documents/tracking-lookup";
import type { SP } from "@/lib/documents";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return <TrackingLookup path="/tracking" detailBase="/my-documents" sp={await searchParams} />;
}
