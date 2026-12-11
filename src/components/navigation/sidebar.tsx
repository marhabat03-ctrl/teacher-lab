"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen, Building2, ClipboardList, Gem, House, Library, LogOut, Menu, MessagesSquare, Puzzle, Radar, School, ShieldCheck, UserRound, X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/misc";
import { logoutAction } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/db";
import { NAV_ITEMS } from "./nav-items";

const ICONS = {
  home: House, book: BookOpen, puzzle: Puzzle, lab: MessagesSquare, cases: ClipboardList, library: Library,
  heritage: Gem, school: School, campus: Building2, radar: Radar, user: UserRound, admin: ShieldCheck,
} as const;

export interface SidebarUser { fullName: string; role: Role; avatarColor: string | null; groupName: string | null }

function NavList({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Негізгі мәзір" className="flex-1 space-y-0.5 overflow-y-auto px-3 scrollbar-thin">
      {NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(role)).map((item) => {
        const Icon = ICONS[item.icon as keyof typeof ICONS];
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors",
              active ? "bg-forest text-white shadow-sm" : "text-ink/80 hover:bg-surface/80 hover:text-ink",
              item.roles && !active && "text-gold-700",
            )}
          >
            <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-gold-200" : "text-sage group-hover:text-forest")} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ProfileBlock({ user }: { user: SidebarUser }) {
  return (
    <div className="m-3 rounded-2xl border border-[#e8e2d4] bg-canvas/70 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={user.fullName} color={user.avatarColor} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">{user.fullName}</p>
          <p className="truncate text-[11.5px] text-ink-muted">{ROLE_LABELS[user.role]}{user.groupName ? ` · ${user.groupName}` : ""}</p>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="rounded-lg p-2 text-ink-muted transition hover:bg-white hover:text-ink" aria-label="Шығу" title="Шығу">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar({ user }: { user: SidebarUser }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-[#e6e0d2] bg-white lg:flex">
        <div className="px-6 pb-5 pt-6"><Link href="/dashboard"><Logo subtitle /></Link></div>
        <NavList role={user.role} />
        <ProfileBlock user={user} />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#e6e0d2] bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard"><Logo /></Link>
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-surface" aria-label="Мәзірді ашу" aria-expanded={open}>
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] animate-fade-up flex-col bg-white shadow-lift">
            <div className="flex items-center justify-between px-5 pb-4 pt-5">
              <Logo />
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-surface" aria-label="Мәзірді жабу"><X className="h-5 w-5" /></button>
            </div>
            <NavList role={user.role} onNavigate={() => setOpen(false)} />
            <ProfileBlock user={user} />
          </aside>
        </div>
      )}
    </>
  );
}
