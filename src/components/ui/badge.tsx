import { cn } from "@/lib/utils";
const tones = {
  navy: "bg-primary/10 text-primary", green: "bg-brand/15 text-brand",
  gray: "bg-muted text-muted-foreground", red: "bg-destructive/10 text-destructive",
};
export function Badge({ tone = "gray", className, ...p }: React.ComponentProps<"span"> & { tone?: keyof typeof tones }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)} {...p} />;
}
