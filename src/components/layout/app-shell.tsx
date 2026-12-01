"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Bell, Building2, FileText, GitBranch, Inbox, LayoutDashboard, LogOut, Menu, PanelLeft, ScrollText, Send, Settings, UserCircle, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: LayoutDashboard, documents: FileText, incoming: Inbox, outgoing: Send, tracking: GitBranch,
  departments: Building2, users: Users, reports: BarChart3, logs: ScrollText, settings: Settings,
  bell: Bell, profile: UserCircle,
} as const;
type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

export function AppShell({ nav, name, roleLabel, logoutAction, badges, children }: {
  badges?: Record<string, number>; nav: readonly NavItem[]; name: string; roleLabel: string; logoutAction: () => Promise<void>; children: React.ReactNode;
}) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const current = nav.find((n) => path.startsWith(n.href))?.label ?? "PaperTrail";
  return (
    <div className="flex h-screen overflow-hidden">
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-primary text-primary-foreground transition-all md:static",
        open ? "translate-x-0" : "-translate-x-full md:translate-x-0", collapsed && "md:w-16")}>
        <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4">
          <FileText className="h-6 w-6 shrink-0 text-emerald-400" />
          <span className={cn("text-lg font-semibold", collapsed && "md:hidden")}>PaperTrail</span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {nav.map(({ href, label, icon }) => {
            const Icon = ICONS[icon]; const active = path.startsWith(href);
            return (
              <Link key={href} href={href} onClick={() => setOpen(false)} title={label}
                className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-white/10",
                  active && "bg-brand font-medium text-white hover:bg-brand")}>
                <Icon className="h-4 w-4 shrink-0" /><span className={cn(collapsed && "md:hidden")}>{label}</span>
                {badges?.[href] ? <span className={cn("ml-auto rounded-full bg-emerald-400 px-1.5 text-xs font-semibold text-primary", collapsed && "md:hidden")}>{badges[href]}</span> : null}
              </Link>
            );
          })}
        </nav>
        <form action={logoutAction} className="border-t border-white/10 p-2">
          <button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-white/10" title="Logout">
            <LogOut className="h-4 w-4 shrink-0" /><span className={cn(collapsed && "md:hidden")}>Logout</span>
          </button>
        </form>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b px-4">
          <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <button className="hidden md:block" onClick={() => setCollapsed((c) => !c)} aria-label="Toggle sidebar"><PanelLeft className="h-5 w-5" /></button>
          <h1 className="font-semibold">{current}</h1>
          <div className="ml-auto text-right text-sm leading-tight"><div className="font-medium">{name}</div><div className="text-xs text-muted-foreground">{roleLabel}</div></div>
        </header>
        <main className="flex-1 overflow-y-auto bg-muted/40 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
