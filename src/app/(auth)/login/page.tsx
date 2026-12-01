import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const p = await getProfile();
  if (p) redirect(p.role === "admin" ? "/admin/dashboard" : "/dashboard");
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary"><FileText className="h-6 w-6 text-emerald-400" /></div>
          <h1 className="text-xl font-semibold text-primary">PaperTrail</h1>
          <p className="text-sm text-muted-foreground">Document Tracking System</p>
        </CardHeader>
        <CardContent><LoginForm /></CardContent>
      </Card>
    </div>
  );
}
