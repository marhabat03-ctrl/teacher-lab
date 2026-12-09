import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/reflection-board/public-shell";
import { normalizeCode } from "@/lib/reflection-boards";

export const metadata: Metadata = { title: "Рефлексия тақтасына кіру", robots: { index: false, follow: false } };

async function go(formData: FormData) {
  "use server";
  const code = normalizeCode(String(formData.get("code") ?? ""));
  redirect(code ? `/r/${code}` : "/r");
}

export default function EnterCodePage() {
  return (
    <PublicShell>
      <h1 className="text-[22px] font-bold">Рефлексия тақтасына кіру</h1>
      <p className="mt-2 text-[15px] text-[#1F3A5F]/75">Мұғалім тақтада көрсеткен 6 таңбалы кодты жазыңыз.</p>
      <form action={go} className="mt-5 flex gap-2">
        <input name="code" required maxLength={12} autoCapitalize="characters" autoComplete="off" aria-label="Тақта коды" placeholder="Мысалы: K7QW2M" className="min-w-0 flex-1 rounded-xl border border-[#EAD9B8] bg-white px-4 py-3 font-mono text-[18px] uppercase tracking-[0.15em] outline-none focus:border-[#2A9D8F]" />
        <button type="submit" className="rounded-xl bg-[#1F3A5F] px-5 text-[15px] font-semibold text-white">Кіру</button>
      </form>
    </PublicShell>
  );
}
