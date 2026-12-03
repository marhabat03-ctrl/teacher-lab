import { ThemeToggle } from "@/components/ui/theme-toggle";
import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, Gem, Library, MessagesSquare, Puzzle, Radar, School } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { KoshkarMuiz, OrnamentDivider, Shanyrak } from "@/components/brand/ornament";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: MessagesSquare, href: "/ai-lab", title: "AI Situation Lab", text: "Жасанды интеллект көмегімен педагогикалық жағдаяттарды модельдеп, кәсіби шешім қабылдау дағдыңызды жетілдіріңіз." },
  { icon: BookOpen, href: "/lectures", title: "Интерактивті лекциялар", text: "Педагогика мен психологияның негізгі теорияларын интерактивті форматта меңгеріңіз." },
  { icon: Puzzle, href: "/gamification", title: "Ойын тапсырмалары", text: "Білімді ойын арқылы бекітіп, тапсырмалар орындаңыз, ұпай жинап, жаңа деңгейлерді ашыңыз." },
  { icon: School, href: "/virtual-classroom", title: "Виртуалды сынып", text: "Виртуалды ортада сабақ өткізу және сыныпты басқару дағдыларын жаттықтырыңыз." },
  { icon: ClipboardCheck, href: "/case-studies", title: "Педагогикалық жағдаяттар", text: "Кәсіби жағдайларды талдап, педагогикалық шешімдер ұсыныңыз." },
  { icon: Radar, href: "/diagnostics", title: "Құзыреттер диагностикасы", text: "Өз біліміңіз бен кәсіби дағдыларыңыздың даму деңгейін бағалаңыз." },
  { icon: Library, href: "/methodology", title: "Әдістемелік қоржын", text: "Сабақ жоспарлары, әдістемелік материалдар мен пайдалы ресурстарды пайдаланыңыз." },
  { icon: Gem, href: "/heritage", title: "Ұлттық мұра және педагогика", text: "Ұлттық құндылықтарды педагогикалық тәжірибемен байланыстырыңыз." },
];

const BENEFITS = ["Интерактивті білім", "Педагогикалық тәжірибе", "Кәсіби даму"];

export const dynamic = "force-dynamic";

export default async function Landing() {
  const user = await getCurrentUser();
  const [lab, ...rest] = FEATURES;
  return (
    <div className="page-bg min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-transparent bg-canvas/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" aria-label="TEACHER LAB"><Logo /></Link>
          <nav className="flex items-center gap-2">
            <ThemeToggle className="p-2" />
            {user ? (
              <LinkButton href="/dashboard">Кабинетке өту</LinkButton>
            ) : (
              <>
                <LinkButton href="/login" variant="ghost">Кіру</LinkButton>
                <LinkButton href="/register">Тіркелу</LinkButton>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8 sm:pt-16">
        <div className="grid items-center gap-14 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="animate-fade-up">
            <p className="eyebrow">Білім · Тәжірибе · Кәсіби даму</p>
            <h1 className="mt-6 text-[33px] leading-[1.12] text-ink sm:text-[48px] lg:text-[54px]" style={{ letterSpacing: "-0.015em" }}>
              Педагогика. Тәжірибе.{" "}
              <span className="block text-brand">Жаңа{" "}
                <span className="relative inline-block">
                  мүмкіндіктер.
                  <svg viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2.5 w-full" aria-hidden>
                    <path d="M2 8 Q75 2 150 7 T298 5" fill="none" stroke="rgb(var(--c-gold))" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </span>
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-[15.5px] leading-[1.7] text-ink-muted sm:text-[16.5px]">
              TEACHER · LAB — педагогикалық білімді тереңдетуге, тәжірибелік дағдыларды қалыптастыруға және кәсіби құзыреттерді дамытуға арналған цифрлық зертхана. Теорияны тәжірибемен ұштастырып, педагогикалық мүмкіндіктеріңізді жаңа деңгейге көтеріңіз.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <LinkButton href={user ? "/dashboard" : "/register"} size="lg">Зертханаға кіру <ArrowRight className="h-4 w-4" /></LinkButton>
              <LinkButton href={user ? "/ai-lab" : "/login?next=/ai-lab"} size="lg" variant="outline"><MessagesSquare className="h-4 w-4 text-gold-600" strokeWidth={1.75} /> AI Situation Lab</LinkButton>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[13.5px] font-medium text-ink-muted">
              {BENEFITS.map((b, i) => (
                <li key={b} className="inline-flex items-center gap-2"><span className={cn("h-[7px] w-[7px] rotate-45", i === 0 ? "bg-wine" : "bg-gold")} aria-hidden />{b}</li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div className="relative aspect-square overflow-hidden rounded-[40px] bg-forest shadow-lift hero-night">
              <div className="kerege-bg-dark absolute inset-0" aria-hidden />
              <div className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-sage/30 blur-3xl" aria-hidden />
              <div className="absolute inset-0 flex items-center justify-center">
                <Shanyrak className="h-[86%] w-[86%] animate-spin-slow" stroke="rgb(var(--c-onpri))" strokeWidth={1.1} />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <KoshkarMuiz className="h-24 w-24 text-gold-200" strokeWidth={1.4} />
              </div>
              <span className="absolute left-6 top-6 rounded-full border border-onpri/15 bg-onpri/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-onpri/75">Teacher · Lab</span>
            </div>
            <div className="absolute -bottom-6 left-4 right-4 animate-fade-up rounded-2xl border border-line bg-card/95 p-4 shadow-lift backdrop-blur sm:-left-10 sm:right-12">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wine text-xs font-semibold text-onpri">АА</span>
                <p className="flex-1 text-[13px]"><b>Ата-ана:</b> Баламның бағасы неге төмен?</p>
                <span className="hidden shrink-0 rounded-full bg-forest-50 px-2 py-0.5 text-[11px] font-bold text-brand sm:inline">AI симуляция</span>
              </div>
            </div>
            <div className="absolute -right-3 top-10 hidden rounded-2xl border border-line bg-card/95 p-3 shadow-lift backdrop-blur sm:block">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600"><Radar className="h-5 w-5" strokeWidth={1.75} /></span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8"><OrnamentDivider /></div>

      {/* ── Ecosystem ────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24" aria-labelledby="modules-title">
        <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            <p className="eyebrow">08 модуль</p>
            <h2 id="modules-title" className="mt-4 text-[26px] sm:text-[34px]">Кәсіби құзыреттерді дамытудың 8 бағыты</h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-muted sm:text-[16px]">Теорияны тәжірибемен ұштастырып, педагогикалық білім мен дағдыларды интерактивті форматта дамытыңыз.</p>
          </div>
        </div>
        <div className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
          <Link href={lab.href} className="group relative overflow-hidden rounded-3xl bg-forest p-7 text-onpri shadow-lift outline-none transition duration-300 hero-night hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-gold/40 sm:col-span-2 sm:p-8 lg:row-span-2">
            <div className="kerege-bg-dark pointer-events-none absolute inset-0" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-sage/20 blur-3xl" aria-hidden />
            <div className="relative flex h-full flex-col">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-onpri/10 text-gold-200 ring-1 ring-onpri/15"><lab.icon className="h-6 w-6" strokeWidth={1.6} /></span>
                <span className="num rounded-full bg-wine px-2.5 py-1 text-[11.5px] font-semibold tracking-[0.12em] text-onpri">01</span>
              </div>
              <h3 className="mt-10 text-[26px] leading-tight text-onpri sm:text-[32px]">{lab.title}</h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-onpri/75">{lab.text}</p>
              <div className="mt-auto space-y-2.5 pt-10">
                <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-onpri/95 px-4 py-2.5 text-[13.5px] text-forest-900">Баламның бағасы неге төмен?</div>
                <div className="flex gap-1 pl-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-pulse-dot rounded-full bg-gold-200" style={{ animationDelay: `${i * 0.2}s` }} />)}</div>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-gold-200">Модульге өту <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </div>
          </Link>
          {rest.map((f, i) => (
            <Link key={f.title} href={f.href} className={cn("group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-card p-6 shadow-card outline-none transition duration-300 hover:-translate-y-1 hover:border-gold-200 hover:shadow-lift focus-visible:border-gold focus-visible:ring-4 focus-visible:ring-gold/25", i === 6 && "lg:col-span-2")}>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-gold-200 shadow-sm transition duration-300 group-hover:scale-105"><f.icon className="h-5 w-5" strokeWidth={1.75} /></span>
                <span className="num text-[12px] font-semibold tracking-[0.16em] text-ink-soft">{String(i + 2).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-6 text-[18px] leading-snug sm:text-[19px]">{f.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{f.text}</p>
              <span className="absolute inset-x-6 bottom-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-500 group-hover:scale-x-100" aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      {/* ── Quote band ───────────────────────────────────── */}
      <section className="relative overflow-hidden bg-forest py-20 text-onpri hero-night sm:py-24" aria-label="Абай Құнанбайұлы дәйексөзі">
        <div className="kerege-bg-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <figure className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
          <OrnamentDivider tone="light" className="mx-auto max-w-[260px]" />
          <blockquote className="mt-10 font-display text-[27px] font-semibold leading-[1.3] text-onpri sm:text-[40px]">
            «Ұстаздық еткен жалықпас, үйретуден балаға.»
          </blockquote>
          <figcaption className="mt-8 inline-flex items-center gap-3 text-[13px] font-semibold uppercase tracking-eyebrow text-gold-200">
            <span className="h-px w-8 bg-gold-200/60" aria-hidden />Абай Құнанбайұлы<span className="h-px w-8 bg-gold-200/60" aria-hidden />
          </figcaption>
          <div className="mt-11 flex justify-center">
            <LinkButton href={user ? "/dashboard" : "/register"} size="lg" variant="gold">Зертханаға кіру <ArrowRight className="h-4 w-4" /></LinkButton>
          </div>
        </figure>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:px-8">
          <Logo />
          <p>© {new Date().getFullYear()} TEACHER · LAB · Педагогтерге арналған цифрлық білім беру және тәжірибе алаңы</p>
          <Link href="/login" className="font-semibold text-brand hover:underline">Кіру</Link>
        </div>
      </footer>
    </div>
  );
}
