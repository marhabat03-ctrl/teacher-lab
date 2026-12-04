import { navLabel } from "@/lib/nav-config";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Gem, MessageCircleQuestion, Settings2, Sparkles, Users } from "lucide-react";
import { FactArt } from "@/components/heritage/fact-art";
import { HERITAGE_FACTS } from "@/data/heritage-facts";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { OrnamentBand } from "@/components/brand/logo";
import { CornerOrnament } from "@/components/brand/ornament";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { HERITAGE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const label = await navLabel("/heritage");
  return { title: label === "Ұлттық мұра" ? "Ұлттық мұра және педагогика" : label };
}

export default async function HeritagePage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const user = await requireUser();
  const { category } = await searchParams;
  const [items, lectures] = await Promise.all([
    db.select("heritage_materials", { where: { status: "published" }, order: { column: "created_at" } }),
    db.select("lectures", { where: { status: "published" } }),
  ]);
  const list = category ? items.filter((i) => i.category === category) : items;

  return (
    <div>
      <PageHeader art="heritage" variant="heritage" eyebrow="Тақырыптық бөлім" title={(await navLabel("/heritage")) === "Ұлттық мұра" ? "Ұлттық мұра және педагогика" : await navLabel("/heritage")} description="Қазақ халқының педагогикалық мұрасы — ұлттық ойындар, мақал-мәтелдер, ауыз әдебиеті, қолөнер — сабақтың нақты оқу мақсатына қызмет ететін құрал ретінде."
        actions={isStaff(user) ? <LinkButton href="/admin/content/heritage" variant="outline"><Settings2 className="h-4 w-4" /> Материалдарды басқару</LinkButton> : undefined} />
      <OrnamentBand className="mb-7 opacity-70" />
      {!category && (
        <section aria-labelledby="facts-title" className="mb-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Білесіз бе?</p>
              <h2 id="facts-title" className="mt-1 text-[22px] font-bold">Қазақ елі туралы қызықты деректер</h2>
            </div>
            <span className="text-[12.5px] text-ink-muted">{HERITAGE_FACTS.length} дерек</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {HERITAGE_FACTS.map((f, i) => (
              <Card key={f.id} id={`fact-${f.id}`} className="flex scroll-mt-24 flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-gold-200 hover:shadow-lift">
                <div className="relative border-b border-line-soft">
                  <FactArt id={f.id} title={f.title} />
                  <span className="absolute left-3 top-3 rounded-full bg-card/90 px-2.5 py-0.5 text-[11px] font-bold text-brand shadow-sm">{String(i + 1).padStart(2, "0")} · {f.tag}</span>
                </div>
                <CardBody className="flex flex-1 flex-col p-5">
                  <h3 className="text-[16.5px] font-bold leading-snug">{f.title}</h3>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-muted">{f.text}</p>
                  <p className="mt-4 flex gap-2 rounded-xl bg-gold-50/70 p-3 text-[13px] font-medium leading-snug"><MessageCircleQuestion className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" /><span><span className="font-semibold text-gold-700">Балаларға сұрақ: </span>{f.ask}</span></p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}
      {!category && <h2 className="mb-4 text-[22px] font-bold">Педагогикалық мұра материалдары</h2>}
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/heritage" className={cn("chip", !category ? "chip-active" : "chip-idle")}>Барлығы</Link>
        {HERITAGE_CATEGORIES.filter((c) => items.some((i) => i.category === c)).map((c) => (
          <Link key={c} href={`/heritage?category=${encodeURIComponent(c)}`} className={cn("chip", category === c ? "chip-active" : "chip-idle")}>{c}</Link>
        ))}
      </div>
      {list.length === 0 ? <EmptyState icon={Gem} title="Материалдар әлі жоқ" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {list.map((h) => {
            const linked = lectures.filter((l) => h.lecture_ids.includes(l.id));
            return (
              <Card key={h.id} id={h.id} className="relative scroll-mt-24 overflow-hidden transition duration-300 hover:border-gold-200 hover:shadow-lift">
                <CornerOrnament className="pointer-events-none absolute right-3 top-3 h-12 w-12 rotate-90 opacity-50" />
                <CardBody className="p-6 sm:p-7">
                  <div className="flex flex-wrap gap-1.5"><Badge tone="gold">{h.category}</Badge><Badge tone="outline"><Users className="h-3 w-3" /> {h.age_group}</Badge></div>
                  <h2 className="mt-4 text-[19px] font-bold leading-snug">{h.title}</h2>
                  <p className="mt-1 text-[13.5px] font-medium text-brand">{h.summary}</p>
                  <p className="mt-3 text-[13.5px] leading-relaxed">{h.content}</p>
                  <div className="mt-5 rounded-xl border-l-2 border-gold bg-gold-50/70 p-4">
                    <p className="text-[11.5px] font-semibold uppercase tracking-eyebrow text-gold-700">Сабақта қолдану</p>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed">{h.pedagogical_use}</p>
                  </div>
                  {linked.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-semibold text-ink-muted">Байланысты тақырыптар:</span>
                      {linked.map((l) => <Link key={l.id} href={`/lectures/${l.id}`} className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-0.5 text-[12px] font-semibold text-brand transition hover:border-gold-200"><BookOpen className="h-3 w-3" />{l.title}</Link>)}
                    </div>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
