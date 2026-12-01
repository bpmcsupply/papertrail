import { DocumentList } from "@/components/documents/document-list";
import type { SP } from "@/lib/documents";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return <DocumentList path="/admin/outgoing" detailBase="/admin/documents" sp={await searchParams} lockType="Outgoing" isAdmin />;
}
