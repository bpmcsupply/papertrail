import { DocumentDetail } from "@/components/documents/document-detail";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <DocumentDetail id={(await params).id} listHref="/my-documents" isAdmin={false} />;
}
