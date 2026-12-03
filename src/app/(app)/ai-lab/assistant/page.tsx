import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AssistantChat } from "@/components/chat/assistant-chat";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "AI педагог-ассистент" };

export default async function AssistantPage() {
  await requireUser();
  return (
    <div>
      <Link href="/ai-lab" className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-forest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> AI Situation Lab</Link>
      <p className="mb-3 inline-flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.2em] text-gold-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />AI Situation Lab</p>
      <h1 className="mb-2 text-[27px] font-bold sm:text-[32px]" style={{ letterSpacing: "-0.025em" }}>AI педагог-ассистент</h1>
      <p className="mb-6 max-w-3xl text-[14.5px] leading-relaxed text-ink-muted">Педагогикалық терминдер, оқыту әдістері, сабақ жоспарлау және ата-анамен қарым-қатынас бойынша кеңес. Ресми нормативтік талаптарды әрдайым ресми дереккөзден тексеріңіз.</p>
      <AssistantChat />
    </div>
  );
}
