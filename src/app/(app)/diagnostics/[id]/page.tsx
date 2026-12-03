import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DiagnosticForm } from "@/components/diagnostics/diagnostic-form";
import { Notice } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { DISCLAIMER_AI_SCORES, STAGE_LABELS } from "@/lib/constants";

export default async function TakeDiagnostic({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const diag = await db.findOne("diagnostics", { id, status: "published" });
  if (!diag) notFound();
  if (await db.findOne("diagnostic_results", { diagnostic_id: id, user_id: user.id })) redirect("/diagnostics");
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/diagnostics" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-forest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Педагогикалық диагностика</Link>
      <p className="eyebrow">{STAGE_LABELS[diag.stage]}</p>
      <h1 className="mt-3 text-[27px] font-bold leading-tight sm:text-[32px]" style={{ letterSpacing: "-0.02em" }}>{diag.title}</h1>
      <p className="mt-2 text-[14.5px] text-ink-muted">{diag.description}</p>
      <Notice tone="info" className="my-6">{diag.items.length} тапсырма. Шамамен 15 минут. Әр кезеңдегі тапсырмалар құрылымы бойынша баламалы, сондықтан нәтижелерді салыстыруға болады. {DISCLAIMER_AI_SCORES}</Notice>
      <DiagnosticForm id={diag.id} items={diag.items} />
    </div>
  );
}
