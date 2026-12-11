import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { NAV_GROUP_LABELS, NAV_ITEMS, type NavGroup, type NavItem } from "@/components/navigation/nav-items";

/** Administrator overrides of the main menu, stored in app_settings under "nav". */
export interface NavItemOverride { label?: string; short?: string; hidden?: boolean; position?: number }
export interface NavConfig { items: Record<string, NavItemOverride>; groups: Partial<Record<NavGroup, string>> }

/** Items that can never be hidden, so nobody locks themselves out. */
export const NAV_LOCKED = ["/dashboard", "/admin"];

export interface ResolvedNav { items: (NavItem & { hidden: boolean })[]; groupLabels: Record<NavGroup, string> }

export const getNavConfig = cache(async (): Promise<NavConfig> => {
  try {
    const row = await db.findOne("app_settings", { key: "nav" });
    const v = (row?.value ?? {}) as Partial<NavConfig>;
    return { items: v.items ?? {}, groups: v.groups ?? {} };
  } catch {
    return { items: {}, groups: {} };
  }
});

export const resolvedNav = cache(async (): Promise<ResolvedNav> => {
  const cfg = await getNavConfig();
  const items = NAV_ITEMS.map((item, i) => {
    const o = cfg.items[item.href] ?? {};
    return {
      ...item,
      label: o.label?.trim() || item.label,
      short: o.short?.trim() || (o.label?.trim() ? undefined : item.short),
      hidden: !NAV_LOCKED.includes(item.href) && !!o.hidden,
      _pos: o.position ?? i + 1,
    };
  }).sort((a, b) => a._pos - b._pos).map(({ _pos, ...rest }) => { void _pos; return rest; });
  const groupLabels = Object.fromEntries((Object.keys(NAV_GROUP_LABELS) as NavGroup[]).map((g) => [g, cfg.groups[g]?.trim() || NAV_GROUP_LABELS[g]])) as Record<NavGroup, string>;
  return { items, groupLabels };
});

/** The current menu name of a section — used for its page title as well. */
export async function navLabel(href: string): Promise<string> {
  const nav = await resolvedNav();
  return nav.items.find((i) => i.href === href)?.label ?? NAV_ITEMS.find((i) => i.href === href)?.label ?? "";
}
