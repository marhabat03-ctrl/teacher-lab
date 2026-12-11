"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AdminNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = [
    { href: "/admin", label: "Шолу", exact: true },
    { href: "/admin/students", label: "Студенттер мен топтар" },
    { href: "/admin/content/courses", label: "Пәндер" },
    { href: "/admin/content/lectures", label: "Лекциялар" },
    { href: "/admin/content/assignments", label: "Тапсырмалар" },
    { href: "/admin/content/cases", label: "Жағдаяттар" },
    { href: "/admin/content/scenarios", label: "AI сценарийлер" },
    { href: "/admin/content/bots", label: "Боттар" },
    { href: "/admin/content/resources", label: "Ресурстар" },
    { href: "/admin/content/heritage", label: "Ұлттық мұра" },
    { href: "/admin/content/classroom", label: "Виртуалды сынып" },
    { href: "/admin/diagnostics", label: "Диагностика" },
    { href: "/admin/reports", label: "Есептер" },
    ...(isAdmin ? [{ href: "/admin/feedback", label: "Кері байланыс" }, { href: "/admin/users", label: "Пайдаланушылар" }, { href: "/admin/settings", label: "Баптаулар" }] : []),
  ];
  return (
    <nav aria-label="Оқытушы кабинеті" className="no-scrollbar -mx-1 mb-8 overflow-x-auto px-1">
      <div className="inline-flex min-w-max gap-1 rounded-2xl border border-line bg-card/80 p-1 shadow-sm">
      {items.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={cn("shrink-0 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition", active ? "bg-forest text-onpri shadow-sm" : "text-ink-muted hover:bg-ivory hover:text-ink")}>{i.label}</Link>
        );
      })}
      </div>
    </nav>
  );
}
