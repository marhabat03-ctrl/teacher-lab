import type { Role } from "@/types/db";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  roles?: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Басты бет", icon: "home" },
  { href: "/lectures", label: "Лекциялар", icon: "book" },
  { href: "/gamification", label: "Ойын тапсырмалары", icon: "puzzle" },
  { href: "/ai-lab", label: "AI Situation Lab", icon: "lab" },
  { href: "/case-studies", label: "Педагогикалық жағдаяттар", icon: "cases" },
  { href: "/methodology", label: "Әдістемелік қоржын", icon: "library" },
  { href: "/heritage", label: "Ұлттық мұра", icon: "heritage" },
  { href: "/virtual-classroom", label: "Виртуалды сынып", icon: "school" },
  { href: "/digital-campus", label: "Цифрлық кампус (3D / VR)", icon: "campus" },
  { href: "/diagnostics", label: "Педагогикалық диагностика", icon: "radar" },
  { href: "/profile", label: "Жеке кабинет", icon: "user" },
  { href: "/admin", label: "Оқытушы кабинеті", icon: "admin", roles: ["teacher", "admin"] },
];
