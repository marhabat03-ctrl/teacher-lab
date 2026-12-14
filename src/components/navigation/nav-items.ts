import type { Role } from "@/types/db";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  group: NavGroup;
  roles?: Role[];
  /** Short label for the mobile tab bar. */
  short?: string;
}

export type NavGroup = "main" | "learn" | "practice" | "growth" | "manage";

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  main: "Зертхана",
  learn: "Білім",
  practice: "Практика",
  growth: "Даму",
  manage: "Басқару",
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Басты бет", icon: "home", group: "main", short: "Басты" },
  { href: "/lectures", label: "Пәндер", icon: "book", group: "learn", short: "Пәндер" },
  { href: "/methodology", label: "Әдістемелік қоржын", icon: "library", group: "learn" },
  { href: "/heritage", label: "Ұлттық мұра", icon: "heritage", group: "learn" },
  { href: "/gamification", label: "Геймификация", icon: "puzzle", group: "practice", short: "Ойын" },
  { href: "/reflection-board", label: "Рефлексия", icon: "board", group: "practice", roles: ["teacher", "admin"] },
  { href: "/ai-lab", label: "AI Situation Lab", icon: "lab", group: "practice", short: "AI Lab" },
  { href: "/case-studies", label: "Педагогикалық жағдаяттар", icon: "cases", group: "practice" },
  { href: "/virtual-classroom", label: "Виртуалды сынып", icon: "school", group: "practice" },
  { href: "/vr-school", label: "VR мектеп", icon: "vr", group: "practice" },
  { href: "/vr-kokshetau", label: "Көкшетау VR саяхат", icon: "mountain", group: "practice" },
  { href: "/digital-campus", label: "Цифрлық кампус", icon: "campus", group: "practice" },
  { href: "/digital-campus-2", label: "Цифрлық кампус 2", icon: "campus", group: "practice" },
  { href: "/picker", label: "Оқушы таңдау", icon: "picker", group: "practice", roles: ["teacher", "admin"] },
  { href: "/diagnostics", label: "Педагогикалық диагностика", icon: "radar", group: "growth" },
  { href: "/profile", label: "Жеке кабинет", icon: "user", group: "growth" },
  { href: "/feedback", label: "Кері байланыс", icon: "feedback", group: "growth" },
  { href: "/admin", label: "Оқытушы кабинеті", icon: "admin", group: "manage", roles: ["teacher", "admin"] },
];

/** Tab-bar items on mobile (the fifth slot opens the full menu). */
export const MOBILE_TABS = ["/dashboard", "/lectures", "/gamification", "/ai-lab"];
