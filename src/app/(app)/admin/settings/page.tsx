import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { ModeBadge, PageHeader } from "@/components/ui/misc";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireRole } from "@/lib/auth/guards";
import { getLevels, getMissions } from "@/lib/scoring/progress";
import { aiProviderLabel, appMode } from "@/lib/env";
import { NavSettingsForm } from "@/components/admin/nav-settings-form";
import { NAV_GROUP_LABELS, NAV_ITEMS, type NavGroup } from "@/components/navigation/nav-items";
import { NAV_LOCKED, getNavConfig, resolvedNav } from "@/lib/nav-config";

export const metadata: Metadata = { title: "Жүйе баптаулары" };

export default async function SettingsPage() {
  await requireRole("admin");
  const [levels, missions] = await Promise.all([getLevels(), getMissions()]);
  const mode = appMode();
  const [cfg, nav] = await Promise.all([getNavConfig(), resolvedNav()]);
  const rows = nav.items.map((item, i) => {
    const def = NAV_ITEMS.find((d) => d.href === item.href)!;
    return { href: item.href, defaultLabel: def.label, label: item.label, defaultShort: def.short, short: cfg.items[item.href]?.short, hidden: item.hidden, position: i + 1, locked: NAV_LOCKED.includes(item.href), group: item.group };
  });
  const groups = (Object.keys(NAV_GROUP_LABELS) as NavGroup[]).map((g) => ({ key: g, defaultLabel: NAV_GROUP_LABELS[g], label: nav.groupLabels[g] }));
  return (
    <div className="space-y-6">
      <PageHeader title="Жүйе баптаулары" description="Мәзір құрылымы, геймификация жүйесі (деңгейлер мен миссиялар) және интеграциялардың күйі." />
      <Card><CardBody className="grid gap-4 sm:grid-cols-2">
        <div><p className="text-[13px] font-semibold">Деректер қоймасы</p><p className="text-[13px] text-ink-muted">{mode.data === "supabase" ? "Supabase PostgreSQL (RLS қосулы)" : "Демо-қойма (.data/demo-db.json). Production үшін Supabase қосыңыз."}</p></div>
        <div><p className="text-[13px] font-semibold">AI интеграциясы</p><div className="mt-1 flex items-center gap-2"><ModeBadge mode={mode.ai} showDemo /><span className="text-[13px] text-ink-muted">{mode.ai === "ai" ? aiProviderLabel() : "AI кілті орнатылмаған (GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY немесе ANTHROPIC_API_KEY)"}</span></div></div>
      </CardBody></Card>
      <Card><CardBody className="p-6">
        <h2 className="h-section mb-1">Мәзір құрылымы</h2>
        <p className="text-quiet mb-5">Бүйір мәзіріндегі бөлімдердің атауын, ретін өзгертіп, қажет емесін жасыра аласыз. Жаңа атау сол бөлімнің бет тақырыбына да шығады. «Басты бет» пен «Оқытушы кабинетін» жасыруға болмайды.</p>
        <NavSettingsForm rows={rows} groups={groups} />
      </CardBody></Card>
      <Card><CardBody className="p-6"><SettingsForm levels={levels} missions={missions} /></CardBody></Card>
    </div>
  );
}
