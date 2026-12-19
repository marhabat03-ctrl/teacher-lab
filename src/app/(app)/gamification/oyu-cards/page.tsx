import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { OyuCardsGame } from "@/components/gamification/oyu-cards";
import { isStaff, requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Ою-өрнек карточкалары" };

/** Сынып ойыны: оқытушы проекторда жүргізеді, оқушылар кезекпен карточка таңдайды. */
export default async function OyuCardsPage() {
  const user = await requireUser();
  return (
    <div>
      <Link href="/gamification" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Геймификация</Link>
      <PageHeader art="games" variant="dark" eyebrow="Сынып ойыны" title="Ою-өрнек карточкалары"
        description="Оқушы бір ою-өрнек карточкасын таңдайды — карточка аударылып, сұрақ шығады. Жауап дұрыс болса, «Қабылданды» басыңыз: карточка жоғалып, келесі оқушының кезегі келеді." />
      <OyuCardsGame canEdit={isStaff(user)} />
    </div>
  );
}
