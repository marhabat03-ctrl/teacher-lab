"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Theme = "light" | "dark";

/** Day / night switch; the choice is remembered on this device. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light"), []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("theme-anim");
    root.dataset.theme = next;
    window.setTimeout(() => root.classList.remove("theme-anim"), 320);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#191C1B" : "#F2EDE2");
    try { localStorage.setItem("tl-theme", next); } catch { /* private mode: still switches for this visit */ }
    setTheme(next);
  };

  const dark = theme === "dark";
  const label = dark ? "Күндізгі режимге ауысу" : "Түнгі режимге ауысу";
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn("relative rounded-xl border border-line bg-card p-2.5 text-ink shadow-sm transition hover:border-gold-200", className)}
      aria-label={label}
      title={label}
    >
      {dark ? <Sun className="h-[18px] w-[18px] text-gold" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
