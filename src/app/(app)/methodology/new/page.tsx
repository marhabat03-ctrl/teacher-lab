import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { ShareResourceForm } from "@/components/methodology/share-form";
import { requireRole } from "@/lib/auth/guards";
import { RESOURCE_CATEGORIES } from "@/lib/constants";

export const metadata = { title: "Материал қосу" };

export default async function ShareResourcePage() {
  await requireRole("teacher", "admin");
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/methodology" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Әдістемелік қоржын</Link>
      <PageHeader eyebrow="Әдістемелік қоржын" variant="academic" title="Материал қосу" description="Әріптестеріңізбен бөліскіңіз келетін сабақ жоспары, ойын, бағалау парағы немесе басқа материалды жүктеңіз. Ол бірден барлық пайдаланушыларға көрінеді." />
      <ShareResourceForm categories={[...RESOURCE_CATEGORIES]} />
    </div>
  );
}
