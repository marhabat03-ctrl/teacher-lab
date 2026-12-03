import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, Gem, Library, MessagesSquare, Puzzle, Radar, School } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { KoshkarMuiz, OrnamentDivider, Shanyrak } from "@/components/brand/ornament";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: MessagesSquare, title: "AI Situation Lab", text: "Ата-анамен, оқушымен, әріптеспен және әкімшілікпен нақты педагогикалық жағдаяттарды диалог арқылы жаттықтырыңыз." },
  { icon: BookOpen, title: "Интерактивті лекциялар", text: "Педагогика, дидактика, тәрбие теориясы, инклюзия — өзін-өзі тексерумен және негізгі терминдермен." },
  { icon: Puzzle, title: "Ойын тапсырмалары", text: "Сәйкестендіру, сөзжұмбақ, сабақ құрастыру, жағдаяттық сынақтар — XP, деңгейлер мен жетістіктер." },
  { icon: School, title: "Виртуалды сынып", text: "Әр түрлі оқушылардан тұратын сыныпта сабақ өткізіп, нұсқаулықтарыңызды бейімдеуді үйреніңіз." },
  { icon: ClipboardCheck, title: "Педагогикалық жағдаяттар", text: "Шынайы кейстерді талдап, шешіміңізге рубрика бойынша кері байланыс алыңыз." },
  { icon: Radar, title: "Құзыреттер диагностикасы", text: "Бастапқы, аралық және қорытынды диагностика арқылы кәсіби өсуіңізді бақылаңыз." },
  { icon: Library, title: "Әдістемелік қоржын", text: "Сабақ жоспарлары, дидактикалық ойындар, бағалау және рефлексия тәсілдері." },
  { icon: Gem, title: "Ұлттық мұра және педагогика", text: "Ұлттық ойындар, мақал-мәтелдер, ауыз әдебиеті — сабақ мақсатына қызмет ететін мұра." },
];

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
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
        <div className="grid items-center gap-14 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="animate-fade-up">
            <p className="eyebrow">Бастауыш білім беру педагогикасы</p>
            <h1 className="mt-6 text-[38px] font-extrabold leading-[1.06] text-ink sm:text-[56px]" style={{ letterSpacing: "-0.035em" }}>
              Болашақ педагогтің{" "}
              <span className="relative whitespace-nowrap text-forest">
                цифрлық білім беру
                <svg viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full" aria-hidden>
                  <path d="M2 8 Q75 2 150 7 T298 5" fill="none" stroke="#B69A63" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </span>{" "}
              зертханасы
            </h1>
            <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-ink-muted">
              TEACHER LAB — теорияны, ойын тапсырмаларын және AI негізіндегі педагогикалық симуляцияларды біріктіретін платформа. Мұнда сіз нақты сыныпқа шықпас бұрын кәсіби шешім қабылдауды жаттықтырасыз.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <LinkButton href={user ? "/dashboard" : "/register"} size="lg">Зертханаға кіру <ArrowRight className="h-4 w-4" /></LinkButton>
              <LinkButton href={user ? "/ai-lab" : "/login"} size="lg" variant="outline">AI Situation Lab</LinkButton>
            </div>
            <ul className="mt-12 flex flex-wrap gap-x-6 gap-y-3 text-[13px] font-medium text-ink-muted">
              {FEATURES.slice(1, 4).map((f) => (
                <li key={f.title} className="inline-flex items-center gap-2"><span className="h-[6px] w-[6px] rotate-45 bg-gold" aria-hidden />{f.title}</li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div className="relative aspect-square overflow-hidden rounded-[40px] bg-forest shadow-lift">
              <div className="kerege-bg-dark absolute inset-0" aria-hidden />
              <div className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-sage/30 blur-3xl" aria-hidden />
              <div className="absolute inset-0 flex items-center justify-center">
                <Shanyrak className="h-[86%] w-[86%] animate-spin-slow" stroke="#F4F0E7" strokeWidth={1.1} />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <KoshkarMuiz className="h-24 w-24 text-gold-200" strokeWidth={1.4} />
              </div>
              <span className="absolute left-6 top-6 rounded-full border border-ivory/15 bg-ivory/[0.06] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory/70">Teacher · Lab</span>
            </div>
            <div className="absolute -bottom-6 left-4 right-4 animate-fade-up rounded-2xl border border-line bg-white/95 p-4 shadow-lift backdrop-blur sm:-left-10 sm:right-12">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-bold text-white">АА</span>
                <p className="flex-1 text-[13px]"><b>Ата-ана:</b> Баламның бағасы неге төмен?</p>
                <span className="hidden shrink-0 rounded-full bg-forest-50 px-2 py-0.5 text-[11px] font-bold text-forest sm:inline">AI симуляция</span>
              </div>
            </div>
            <div className="absolute -right-3 top-10 hidden rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur sm:block">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600"><Radar className="h-5 w-5" strokeWidth={1.75} /></span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8"><OrnamentDivider /></div>

      {/* ── Ecosystem ────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="max-w-2xl text-[30px] font-bold leading-tight sm:text-[38px]" style={{ letterSpacing: "-0.03em" }}>Кәсіби құзыреттерді дамытуға арналған толық экожүйе</h2>
          <p className="num font-mono text-[12px] uppercase tracking-[0.2em] text-gold-600">08 модуль</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="group relative overflow-hidden rounded-3xl bg-forest-900 p-7 text-ivory shadow-lift sm:col-span-2 lg:row-span-2">
            <div className="lab-grid pointer-events-none absolute inset-0" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-sage/25 blur-3xl" aria-hidden />
            <div className="relative flex h-full flex-col">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ivory/10 text-gold-200 ring-1 ring-ivory/15"><lab.icon className="h-6 w-6" strokeWidth={1.6} /></span>
                <span className="font-mono text-[12px] tracking-[0.18em] text-sage-200">01</span>
              </div>
              <h3 className="mt-10 text-[28px] font-bold leading-tight text-ivory sm:text-[34px]" style={{ letterSpacing: "-0.02em" }}>{lab.title}</h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ivory/70">{lab.text}</p>
              <div className="mt-auto space-y-2.5 pt-10">
                <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-sage-100 px-4 py-2.5 text-[13px] text-ink">Баламның бағасы неге төмен?</div>
                <div className="flex gap-1 pl-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-pulse-dot rounded-full bg-gold-200" style={{ animationDelay: `${i * 0.2}s` }} />)}</div>
              </div>
            </div>
          </div>
          {rest.map((f, i) => (
            <div key={f.title} className={cn("group relative overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-gold-200 hover:shadow-lift", i === 6 && "lg:col-span-2")}>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ivory text-forest ring-1 ring-line transition group-hover:bg-forest group-hover:text-gold-200"><f.icon className="h-5 w-5" strokeWidth={1.75} /></span>
                <span className="num font-mono text-[12px] tracking-[0.18em] text-ink-soft">{String(i + 2).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-6 text-[16px] font-semibold leading-snug">{f.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">{f.text}</p>
              <span className="absolute inset-x-6 bottom-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-500 group-hover:scale-x-100" aria-hidden />
            </div>
          ))}
        </div>
      </section>

      {/* ── Quote band ───────────────────────────────────── */}
      <section className="relative overflow-hidden bg-forest py-20 text-ivory">
        <div className="kerege-bg-dark pointer-events-none absolute inset-0" aria-hidden />
        <Shanyrak className="pointer-events-none absolute -left-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 opacity-[0.12]" stroke="#F4F0E7" />
        <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
          <OrnamentDivider tone="light" className="mx-auto max-w-xs" />
          <p className="mt-10 text-[24px] font-semibold leading-snug text-ivory sm:text-[34px]" style={{ letterSpacing: "-0.02em" }}>«Ұстаздық еткен жалықпас, үйретуден балаға»</p>
          <p className="mt-5 text-[13px] font-semibold uppercase tracking-eyebrow text-gold-200">Абай</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <LinkButton href={user ? "/dashboard" : "/register"} size="lg" variant="gold">Зертханаға кіру <ArrowRight className="h-4 w-4" /></LinkButton>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:px-8">
          <Logo />
          <p>© {new Date().getFullYear()} TEACHER LAB · Болашақ педагогтің цифрлық білім беру зертханасы</p>
          <Link href="/login" className="font-semibold text-forest hover:underline">Кіру</Link>
        </div>
      </footer>
    </div>
  );
}
