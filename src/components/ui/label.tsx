"use client";
import * as L from "@radix-ui/react-label";
import { cn } from "@/lib/utils";
export function Label({ className, ...p }: React.ComponentProps<typeof L.Root>) {
  return <L.Root className={cn("text-sm font-medium leading-none", className)} {...p} />;
}
