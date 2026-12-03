import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { OrnamentDivider, Shanyrak } from "@/components/brand/ornament";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-forest lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="kerege-bg-dark absolute inset-0" aria-hidden />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sage/25 blur-3xl" aria-hidden />
        <Shanyrak className="pointer-events-none absolute -bottom-40 -right-40 h-[560px] w-[560px] animate-spin-slow opacity-[0.18]" stroke="#F4F0E7" />
        <Link href="/" className="relative w-fit"><Logo inverted subtitle /></Link>
        <div className="relative max-w-md">
          <p className="eyebrow text-gold-200 before:bg-gold-200">Бастауыш білім беру педагогикасы</p>
          <h2 className="mt-5 text-[36px] font-bold leading-[1.12] text-ivory" style={{ letterSpacing: "-0.03em" }}>Болашақ ұстаздың кәсіби шеберлігі осы жерде қалыптасады.</h2>
          <p className="mt-5 text-[15px] leading-relaxed text-ivory/70">Лекциялар, ойын тапсырмалары, AI симуляциялар және виртуалды сынып — бір цифрлық зертханада.</p>
        </div>
        <div className="relative max-w-md">
          <OrnamentDivider tone="light" className="mb-5" />
          <p className="text-[14px] italic text-ivory/65">«Ұстаздық еткен жалықпас, үйретуден балаға» — Абай</p>
        </div>
      </aside>
      <main className="page-bg flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[440px] animate-fade-up">
          <Link href="/" className="mb-10 inline-block lg:hidden"><Logo subtitle /></Link>
          <p className="eyebrow mb-4">TEACHER LAB</p>
          <h1 className="text-[30px] font-bold leading-tight" style={{ letterSpacing: "-0.025em" }}>{title}</h1>
          <p className="mb-8 mt-2 text-[15px] text-ink-muted">{subtitle}</p>
          <div className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
