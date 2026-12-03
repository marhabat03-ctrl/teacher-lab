import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ClipboardList, Settings2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { CASE_CATEGORIES, DIFFICULTY_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Педагогикалық жағдаяттар" };

export default async function CasesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const user = await requireUser();
  const { category } = await searchParams;
  const [cases, subs] = await Promise.all([
    db.select("case_studies", { where: { status: "published" }, order: { column: "created_at" } }),
    db.select("case_submissions", { where: { user_id: user.id } }),
  ]);
  const list = category ? cases.filter((c) => c.category === category) : cases;
  const best = (id: string) => Math.max(-1, ...subs.filter((s) => s.case_id === id).map((s) => s.score));
  const used = CASE_CATEGORIES.filter((c) => cases.some((x) => x.category === c));

  return (
    <div>
      <PageHeader art="cases" eyebrow="Кейс-әдіс" title="Педагогикалық жағдаяттар" description="Бастауыш мектептегі шынайы жағдаяттарды талдап, кәсіби шешім ұсыныңыз. Жауабыңыз рубрика бойынша талданады, содан кейін ұсынылған шешіммен салыстыра аласыз."
        actions={isStaff(user) ? <LinkButton href="/admin/content/cases" variant="outline"><Settings2 className="h-4 w-4" /> Жағдаяттарды басқару</LinkButton> : undefined} />
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/case-studies" className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", !category ? "border-gold bg-gold-50 text-gold-700" : "border-[#e6e0d2] bg-white text-ink-muted")}>Барлығы</Link>
        {used.map((c) => <Link key={c} href={`/case-studies?category=${encodeURIComponent(c)}`} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", category === c ? "border-gold bg-gold-50 text-gold-700" : "border-[#e6e0d2] bg-white text-ink-muted")}>{c}</Link>)}
      </div>
      {list.length === 0 ? <EmptyState icon={ClipboardList} title="Жағдаяттар табылмады" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c) => {
            const b = best(c.id);
            return (
              <Link key={c.id} href={`/case-studies/${c.id}`} className="group flex flex-col rounded-2xl border border-[#ebe6da] bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1.5"><Badge tone="sage">{c.category}</Badge><Badge tone="outline">{DIFFICULTY_LABELS[c.difficulty]}</Badge></div>
                  {b >= 0 && <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest"><CheckCircle2 className="h-4 w-4" />{b}%</span>}
                </div>
                <h2 className="mt-3 text-[15.5px] font-semibold group-hover:text-forest">{c.title}</h2>
                <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-ink-muted">{c.situation}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
