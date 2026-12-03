import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Gem, Settings2, Users } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { OrnamentBand } from "@/components/brand/logo";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { HERITAGE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ұлттық мұра және педагогика" };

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
      <PageHeader art="heritage" eyebrow="Тақырыптық бөлім" title="Ұлттық мұра және педагогика" description="Қазақ халқының педагогикалық мұрасы — ұлттық ойындар, мақал-мәтелдер, ауыз әдебиеті, қолөнер — сабақтың нақты оқу мақсатына қызмет ететін құрал ретінде."
        actions={isStaff(user) ? <LinkButton href="/admin/content/heritage" variant="outline"><Settings2 className="h-4 w-4" /> Материалдарды басқару</LinkButton> : undefined} />
      <OrnamentBand className="mb-6 opacity-60" />
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/heritage" className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", !category ? "border-gold bg-gold-50 text-gold-700" : "border-[#dbe5ef] bg-white text-ink-muted")}>Барлығы</Link>
        {HERITAGE_CATEGORIES.filter((c) => items.some((i) => i.category === c)).map((c) => (
          <Link key={c} href={`/heritage?category=${encodeURIComponent(c)}`} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", category === c ? "border-gold bg-gold-50 text-gold-700" : "border-[#dbe5ef] bg-white text-ink-muted")}>{c}</Link>
        ))}
      </div>
      {list.length === 0 ? <EmptyState icon={Gem} title="Материалдар әлі жоқ" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {list.map((h) => {
            const linked = lectures.filter((l) => h.lecture_ids.includes(l.id));
            return (
              <Card key={h.id} id={h.id} className="scroll-mt-24">
                <CardBody className="p-6">
                  <div className="flex flex-wrap gap-1.5"><Badge tone="gold">{h.category}</Badge><Badge tone="outline"><Users className="h-3 w-3" /> {h.age_group}</Badge></div>
                  <h2 className="mt-3 text-[17px] font-semibold">{h.title}</h2>
                  <p className="mt-1 text-[13.5px] font-medium text-forest">{h.summary}</p>
                  <p className="mt-3 text-[13.5px] leading-relaxed">{h.content}</p>
                  <div className="mt-4 rounded-xl bg-canvas p-4">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-gold-600">Сабақта қолдану</p>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed">{h.pedagogical_use}</p>
                  </div>
                  {linked.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-semibold text-ink-muted">Байланысты лекциялар:</span>
                      {linked.map((l) => <Link key={l.id} href={`/lectures/${l.id}`} className="inline-flex items-center gap-1 rounded-full border border-[#dbe5ef] px-2.5 py-0.5 text-[12px] font-semibold text-forest hover:border-sage"><BookOpen className="h-3 w-3" />{l.title}</Link>)}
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
