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
    ...(isAdmin ? [{ href: "/admin/users", label: "Пайдаланушылар" }, { href: "/admin/settings", label: "Баптаулар" }] : []),
  ];
  return (
    <nav aria-label="Оқытушы кабинеті" className="scrollbar-thin -mx-1 mb-7 flex gap-1 overflow-x-auto px-1 pb-1">
      {items.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition", active ? "bg-forest text-white" : "border border-[#dbe5ef] bg-white text-ink-muted hover:text-ink")}>{i.label}</Link>
        );
      })}
    </nav>
  );
}
