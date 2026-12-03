import Link from "next/link";
import { BookOpen, ClipboardCheck, Gem, Library, MessagesSquare, Puzzle, Radar, School } from "lucide-react";
import { Logo, OrnamentBand } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";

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
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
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
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-fade-up">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-200 bg-white px-3 py-1 text-[12.5px] font-semibold text-gold-700">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Бастауыш білім беру педагогикасы
            </p>
            <h1 className="text-[40px] font-extrabold leading-[1.08] sm:text-[54px]">
              Болашақ педагогтің <span className="text-forest">цифрлық білім беру</span> зертханасы
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-muted">
              TEACHER LAB — теорияны, ойын тапсырмаларын және AI негізіндегі педагогикалық симуляцияларды біріктіретін платформа. Мұнда сіз нақты сыныпқа шықпас бұрын кәсіби шешім қабылдауды жаттықтырасыз.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={user ? "/dashboard" : "/register"} size="lg">Зертханаға кіру</LinkButton>
              <LinkButton href={user ? "/ai-lab" : "/login"} size="lg" variant="outline">AI Situation Lab</LinkButton>
            </div>
          </div>

          <div className="relative">
            <div className="ornament-bg absolute -inset-6 rounded-[28px] opacity-80" />
            <div className="relative rounded-2xl border border-[#e7e1d3] bg-white p-5 shadow-lift">
              <div className="flex items-center gap-3 border-b border-[#efeadf] pb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-sm font-bold text-white">АА</span>
                <div>
                  <p className="text-sm font-semibold">Ата-ана · Талапшыл</p>
                  <p className="text-[12px] text-ink-muted">Симуляция · Төмен баға</p>
                </div>
              </div>
              <div className="space-y-3 py-4 text-[13.5px]">
                <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-surface px-4 py-2.5">Сәлеметсіз бе! Баламның соңғы бақылау жұмысынан бағасы неге төмен? Үйде жақсы дайындалған еді.</p>
                <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-forest px-4 py-2.5 text-white">Сәлеметсіз бе! Алаңдауыңыз түсінікті. Жұмысын критерийлер бойынша бірге қарап шығайық...</p>
                <p className="max-w-[70%] rounded-2xl rounded-tl-sm bg-surface px-4 py-2.5">Жарайды, қашан келсем болады?</p>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[#efeadf] pt-4 text-center">
                {[["Коммуникация", "4/5"], ["Эмпатия", "5/5"], ["Шешім", "4/5"]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-canvas px-2 py-2.5">
                    <p className="text-[11px] text-ink-muted">{k}</p>
                    <p className="text-[15px] font-bold text-forest">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <OrnamentBand className="mx-auto max-w-6xl px-8 opacity-60" />

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <h2 className="max-w-2xl text-[28px] font-bold">Кәсіби құзыреттерді дамытуға арналған толық экожүйе</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-[#ebe6da] bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest"><f.icon className="h-5 w-5" /></span>
              <h3 className="mt-4 text-[15px] font-semibold">{f.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#e6e0d2]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 py-8 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:px-8">
          <Logo />
          <p>© {new Date().getFullYear()} TEACHER LAB · Болашақ педагогтің цифрлық білім беру зертханасы</p>
          <Link href="/login" className="font-semibold text-forest">Кіру</Link>
        </div>
      </footer>
    </div>
  );
}
