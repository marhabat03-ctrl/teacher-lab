import { navLabel } from "@/lib/nav-config";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, Settings2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { CASE_CATEGORIES, DIFFICULTY_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/case-studies") };
}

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
      <PageHeader art="cases" eyebrow="Кейс-әдіс" title={await navLabel("/case-studies")} description="Бастауыш мектептегі шынайы жағдаяттарды талдап, кәсіби шешім ұсыныңыз. Жауабыңыз рубрика бойынша талданады, содан кейін ұсынылған шешіммен салыстыра аласыз."
        actions={isStaff(user) ? <LinkButton href="/admin/content/cases" variant="outline"><Settings2 className="h-4 w-4" /> Жағдаяттарды басқару</LinkButton> : undefined} />
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/case-studies" className={cn("chip", !category ? "chip-active" : "chip-idle")}>Барлығы</Link>
        {used.map((c) => <Link key={c} href={`/case-studies?category=${encodeURIComponent(c)}`} className={cn("chip", category === c ? "chip-active" : "chip-idle")}>{c}</Link>)}
      </div>
      {list.length === 0 ? <EmptyState icon={ClipboardList} title="Жағдаяттар табылмады" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c) => {
            const b = best(c.id);
            return (
              <Link key={c.id} href={`/case-studies/${c.id}`} className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card p-6 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-gold-200 hover:shadow-lift">
                <span className="absolute left-0 top-6 h-10 w-[3px] rounded-r-full bg-gold transition-all duration-300 group-hover:h-16" aria-hidden />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5"><Badge tone="sage">{c.category}</Badge><Badge tone="outline">{DIFFICULTY_LABELS[c.difficulty]}</Badge></div>
                  {b >= 0 && <span className="num inline-flex shrink-0 items-center gap-1 rounded-full bg-forest-50 px-2 py-0.5 text-[12px] font-bold text-brand"><CheckCircle2 className="h-3.5 w-3.5" />{b}%</span>}
                </div>
                <h2 className="mt-4 text-[16px] font-semibold leading-snug transition group-hover:text-brand">{c.title}</h2>
                <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-ink-muted">{c.situation}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand transition-all group-hover:gap-2.5">Талдау <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
