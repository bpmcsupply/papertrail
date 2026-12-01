import * as React from "react";
import { cn } from "@/lib/utils";
const base = "flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
export function Input({ className, ...p }: React.ComponentProps<"input">) { return <input className={cn(base, className)} {...p} />; }
export function Textarea({ className, ...p }: React.ComponentProps<"textarea">) { return <textarea className={cn(base, "h-auto min-h-[72px] py-2", className)} {...p} />; }
export function Select({ className, ...p }: React.ComponentProps<"select">) { return <select className={cn(base, "pr-8", className)} {...p} />; }
