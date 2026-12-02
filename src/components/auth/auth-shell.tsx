import Link from "next/link";
import { Logo, OrnamentBand } from "@/components/brand/logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-forest lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="ornament-bg absolute inset-0 opacity-60" />
        <Link href="/" className="relative"><Logo inverted subtitle /></Link>
        <div className="relative max-w-md">
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-gold-200">Бастауыш білім беру педагогикасы</p>
          <h2 className="mt-4 text-[34px] font-bold leading-tight text-white">Болашақ ұстаздың кәсіби шеберлігі осы жерде қалыптасады.</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/75">Лекциялар, ойын тапсырмалары, AI симуляциялар және виртуалды сынып — бір цифрлық зертханада.</p>
        </div>
        <div className="relative">
          <OrnamentBand className="mb-4 opacity-70" />
          <p className="text-[13px] italic text-white/60">«Ұстаздық еткен жалықпас, үйретуден балаға» — Абай</p>
        </div>
      </aside>
      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[440px] animate-fade-up">
          <Link href="/" className="mb-10 inline-block lg:hidden"><Logo subtitle /></Link>
          <h1 className="text-[28px] font-bold">{title}</h1>
          <p className="mb-8 mt-2 text-[15px] text-ink-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
