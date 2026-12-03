import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { ModeBadge, PageHeader } from "@/components/ui/misc";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireRole } from "@/lib/auth/guards";
import { getLevels, getMissions } from "@/lib/scoring/progress";
import { aiProviderLabel, appMode } from "@/lib/env";

export const metadata: Metadata = { title: "Жүйе баптаулары" };

export default async function SettingsPage() {
  await requireRole("admin");
  const [levels, missions] = await Promise.all([getLevels(), getMissions()]);
  const mode = appMode();
  return (
    <div className="space-y-6">
      <PageHeader title="Жүйе баптаулары" description="Геймификация жүйесін (деңгейлер мен миссиялар) баптау және интеграциялардың күйі." />
      <Card><CardBody className="grid gap-4 sm:grid-cols-2">
        <div><p className="text-[13px] font-semibold">Деректер қоймасы</p><p className="text-[13px] text-ink-muted">{mode.data === "supabase" ? "Supabase PostgreSQL (RLS қосулы)" : "Демо-қойма (.data/demo-db.json). Production үшін Supabase қосыңыз."}</p></div>
        <div><p className="text-[13px] font-semibold">AI интеграциясы</p><div className="mt-1 flex items-center gap-2"><ModeBadge mode={mode.ai} /><span className="text-[13px] text-ink-muted">{mode.ai === "ai" ? aiProviderLabel() : "AI кілті орнатылмаған (GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY немесе ANTHROPIC_API_KEY)"}</span></div></div>
      </CardBody></Card>
      <Card><CardBody className="p-6"><SettingsForm levels={levels} missions={missions} /></CardBody></Card>
    </div>
  );
}
