"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen, Building2, ClipboardList, Gem, Glasses, House, Library, LogOut, Menu, MessagesSquare, MessageSquareHeart, Puzzle, Radar, School, ShieldCheck, UserRound, X, ScanFace, QrCode, MountainSnow
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Shanyrak } from "@/components/brand/ornament";
import { Avatar } from "@/components/ui/misc";
import { logoutAction } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/db";
import { MOBILE_TABS, type NavGroup, type NavItem } from "./nav-items";

/** Menu as configured by the administrator (labels, order, hidden items). */
export interface NavData { items: (NavItem & { hidden: boolean })[]; groupLabels: Record<NavGroup, string> }

const ICONS = {
  home: House, book: BookOpen, puzzle: Puzzle, lab: MessagesSquare, cases: ClipboardList, library: Library,
  heritage: Gem, school: School, radar: Radar, user: UserRound, admin: ShieldCheck, feedback: MessageSquareHeart, vr: Glasses, campus: Building2, picker: ScanFace, board: QrCode, mountain: MountainSnow,
} as const;

export interface SidebarUser { fullName: string; role: Role; avatarColor: string | null; groupName: string | null }

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function NavList({ role, nav, onNavigate }: { role: Role; nav: NavData; onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = nav.items.filter((i) => !i.hidden && (!i.roles || i.roles.includes(role)));
  const groups = [...new Set(items.map((i) => i.group))] as NavGroup[];
  return (
    <nav aria-label="Негізгі мәзір" className="no-scrollbar relative flex-1 space-y-6 overflow-y-auto px-4 pb-4">
      {groups.map((g) => (
        <div key={g}>
          <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-eyebrow text-onpri/40">{nav.groupLabels[g]}</p>
          <ul className="space-y-0.5">
            {items.filter((i) => i.group === g).map((item) => {
              const Icon = ICONS[item.icon as keyof typeof ICONS];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors duration-200",
                      active ? "bg-onpri/[0.09] text-onpri" : "text-onpri/70 hover:bg-onpri/[0.05] hover:text-onpri",
                    )}
                  >
                    {active && <span className="absolute -left-4 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gold" aria-hidden />}
                    <Icon className={cn("h-[18px] w-[18px] shrink-0 transition-colors", active ? "text-gold" : "text-onpri/45 group-hover:text-gold-200")} strokeWidth={1.75} />
                    <span className="truncate">{item.label}</span>
                    {active && <span className="ml-auto h-[5px] w-[5px] rotate-45 bg-gold" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ProfileBlock({ user }: { user: SidebarUser }) {
  return (
    <div className="relative m-4 mt-2 rounded-2xl border border-onpri/10 bg-onpri/[0.05] p-3 backdrop-blur">
      <div className="flex items-center gap-3">
        <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={user.fullName} color={user.avatarColor} className="ring-forest" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-onpri">{user.fullName}</p>
            <p className="truncate text-[11.5px] text-onpri/55">{ROLE_LABELS[user.role]}{user.groupName ? ` · ${user.groupName}` : ""}</p>
          </div>
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="rounded-lg p-2 text-onpri/55 transition hover:bg-onpri/10 hover:text-onpri" aria-label="Шығу" title="Шығу">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

function SidebarPanel({ user, nav, onNavigate, onClose }: { user: SidebarUser; nav: NavData; onNavigate?: () => void; onClose?: () => void }) {
  return (
    <>
      <div className="kerege-bg-dark pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <Shanyrak className="pointer-events-none absolute -bottom-28 -left-24 h-[340px] w-[340px] opacity-[0.12]" stroke="rgb(var(--c-onpri))" />
      <div className="relative flex items-center justify-between px-6 pb-7 pt-7">
        <Link href="/dashboard" onClick={onNavigate}><Logo inverted subtitle /></Link>
        {onClose && <button onClick={onClose} className="rounded-lg p-2 text-onpri/70 hover:bg-onpri/10" aria-label="Мәзірді жабу"><X className="h-5 w-5" /></button>}
      </div>
      <NavList role={user.role} nav={nav} onNavigate={onNavigate} />
      <ProfileBlock user={user} />
    </>
  );
}

export function Sidebar({ user, nav }: { user: SidebarUser; nav: NavData }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Fixed mobile slots, skipping hidden sections and filling up from the menu order.
  const visible = nav.items.filter((i) => !i.hidden && (!i.roles || i.roles.includes(user.role)) && i.href !== "/admin");
  const preferred = MOBILE_TABS.map((href) => visible.find((i) => i.href === href)).filter((i): i is NavData["items"][number] => !!i);
  const tabs = [...preferred, ...visible.filter((i) => !preferred.includes(i))].slice(0, 4);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col overflow-hidden bg-forest lg:flex">
        <SidebarPanel user={user} nav={nav} />
      </aside>

      {/* Mobile: top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-canvas/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link href="/dashboard"><Logo size={32} /></Link>
        <button onClick={() => setOpen(true)} className="rounded-xl border border-line bg-card p-2 text-ink shadow-sm" aria-label="Мәзірді ашу" aria-expanded={open}>
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile: bottom tab bar */}
      <nav aria-label="Жылдам мәзір" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((t) => {
            const Icon = ICONS[t.icon as keyof typeof ICONS];
            const active = isActive(pathname, t.href);
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold transition", active ? "text-brand" : "text-ink-soft")}>
                  {active && <span className="absolute top-0 h-[2px] w-8 rounded-b-full bg-gold" aria-hidden />}
                  <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.6} />
                  {t.short ?? t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button onClick={() => setOpen(true)} className="flex w-full flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold text-ink-soft" aria-label="Толық мәзір" aria-expanded={open}>
              <Menu className="h-5 w-5" strokeWidth={1.6} />
              Мәзір
            </button>
          </li>
        </ul>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Мәзір">
          <div className="absolute inset-0 bg-forest-900/40 backdrop-blur-[3px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[296px] max-w-[86vw] animate-fade-up flex-col overflow-hidden bg-forest shadow-lift">
            <SidebarPanel user={user} nav={nav} onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}

/** Current section label for the top bar (client-side, from the pathname). */
export function CurrentSection({ nav }: { nav: NavData }) {
  const pathname = usePathname();
  const item = nav.items.find((i) => isActive(pathname, i.href));
  if (!item) return null;
  return (
    <span className="hidden items-center gap-2 text-[12.5px] font-medium text-ink-muted md:inline-flex">
      <span className="text-ink-soft">{nav.groupLabels[item.group]}</span>
      <span className="h-[5px] w-[5px] rotate-45 bg-gold" aria-hidden />
      <span className="font-semibold text-ink">{item.label}</span>
    </span>
  );
}
