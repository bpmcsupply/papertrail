import { DocumentList } from "@/components/documents/document-list";
import type { SP } from "@/lib/documents";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return <DocumentList path="/my-documents" detailBase="/my-documents" sp={await searchParams} isAdmin={false} emptyHint="Only documents assigned to you or your department appear here." />;
}
