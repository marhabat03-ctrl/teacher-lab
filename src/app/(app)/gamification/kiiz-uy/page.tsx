import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { KiizUyGame } from "@/components/gamification/kiiz-uy";
import { isStaff, requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Киіз үй тігу және дастарқан жаю" };

/** Сынып ойыны: тестке дұрыс жауап берген сайын киіз үй тігіліп, дастарқан жайылады. */
export default async function KiizUyPage() {
  const user = await requireUser();
  return (
    <div>
      <Link href="/gamification" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Геймификация</Link>
      <PageHeader art="games" variant="dark" eyebrow="Ұлттық құндылық · тест ойыны" title="Киіз үй тігу және дастарқан жаю"
        description="Әр дұрыс жауап киіз үйге бір бөлік қосады: кереге, есік, шаңырақ, уық… Үй тігілген соң, төрге дастарқан жайылып, тағам қойылады. Қате жауап берілген сұрақ соңында қайта оралады." />
      <KiizUyGame canEdit={isStaff(user)} />
    </div>
  );
}
