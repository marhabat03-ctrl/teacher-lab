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
      <Link href="/ai-lab" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted hover:text-forest"><ArrowLeft className="h-4 w-4" /> AI Situation Lab</Link>
      <h1 className="mb-1 text-[24px] font-bold">AI педагог-ассистент</h1>
      <p className="mb-5 text-[14px] text-ink-muted">Педагогикалық терминдер, оқыту әдістері, сабақ жоспарлау және ата-анамен қарым-қатынас бойынша кеңес. Ресми нормативтік талаптарды әрдайым ресми дереккөзден тексеріңіз.</p>
      <AssistantChat />
    </div>
  );
}
