import { LinkButton } from "@/components/ui/button";
import { LogoMark } from "@/components/brand/logo";
import { Shanyrak } from "@/components/brand/ornament";

export default function NotFound() {
  return (
    <div className="page-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      <Shanyrak className="pointer-events-none absolute h-[520px] w-[520px] opacity-[0.12]" stroke="rgb(var(--c-forest))" />
      <LogoMark size={56} className="relative" />
      <p className="num relative mt-8 font-mono text-[12px] uppercase tracking-[0.24em] text-gold-600">404</p>
      <h1 className="relative mt-3 text-[28px] font-bold">Бет табылмады</h1>
      <p className="relative mt-2 max-w-md text-ink-muted">Сіз іздеген бет жоқ немесе жойылған. Мекенжайды тексеріңіз.</p>
      <LinkButton href="/dashboard" className="relative mt-7">Басты бетке оралу</LinkButton>
    </div>
  );
}
