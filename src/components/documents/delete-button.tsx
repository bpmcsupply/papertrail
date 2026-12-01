"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { deleteDocument } from "@/lib/actions/documents";
import { Button } from "@/components/ui/button";

export function DeleteDocumentButton({ id, tracking, redirectTo, label }: { id: string; tracking: string; redirectTo?: string; label?: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const go = () => {
    if (!confirm(`Permanently delete ${tracking} and its tracking history? This cannot be undone.`)) return;
    start(async () => {
      const r = await deleteDocument(id);
      if (!r.ok) return toast.error(r.error);
      toast.success(`${tracking} deleted`);
      redirectTo ? router.push(redirectTo) : router.refresh();
    });
  };
  return (
    <Button variant={label ? "destructive" : "ghost"} size={label ? "default" : "icon"} title="Delete" disabled={pending} onClick={go}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className={label ? "h-4 w-4" : "h-4 w-4 text-destructive"} />}{label && "Delete"}
    </Button>
  );
}
