import type { Metadata } from "next";
import { Glasses, Maximize2 } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { Card, CardBody } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Көкшетау — VR саяхат" };

const SRC = "/kokshetau";

const HOW: [string, string][] = [
  ["Компьютерде", "тінтуірмен сүйреп айналдырыңыз, дөңгелекпен жақындатыңыз"],
  ["Телефонда", "саусақпен сүйреңіз немесе «Гироскоп» батырмасын басыңыз"],
  ["VR мәзірі", "контроллер сәулесімен басыңыз немесе батырмаға 2 секунд қараңыз"],
  ["Саяхат соңында", "«Сұрақтарға жауап беру» — жауапты .txt етіп мұғалімге жіберу"],
];

/** Сәкен Сейфуллиннің «Көкшетау» поэмасы бойынша 360° VR әдеби саяхат (kokshetau-vr → public/kokshetau). */
export default async function VrKokshetauPage() {
  await requireUser();
  return (
    <div>
      <PageHeader art="classroom" eyebrow="360° әдеби саяхат" title="«Көкшетау» — VR саяхат"
        description="Сәкен Сейфуллиннің «Көкшетау» поэмасында жырланған жерлерді аралаңыз: Бурабай, Оқжетпес, Жұмбақтас, Жеке батыр, Абылай алаңы. Саяхат соңында мұғалімнің сұрақтарына жауап беріңіз."
        actions={<a href={SRC} target="_blank" rel="noopener" className={buttonClass("primary")}><Maximize2 className="h-4 w-4" /> Толық экранда ашу</a>} />
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d2] bg-[#06131f] shadow-sm">
        <iframe src={SRC} title="«Көкшетау» — 360° VR әдеби саяхат"
          allow="xr-spatial-tracking; fullscreen; autoplay; gyroscope; accelerometer" allowFullScreen
          className="block h-[72vh] min-h-[420px] w-full" />
      </div>
      <Card className="mt-6">
        <CardBody>
          <div className="flex items-start gap-3">
            <Glasses className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
            <div>
              <h2 className="text-[16px] font-bold">VR көзілдірікте (Meta Quest)</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                Осы бетті Quest-тегі <b>Meta Quest Browser</b>-де ашып, «Толық экранда ашу» батырмасын басыңыз, сосын «VR режиміне өту» батырмасын таңдаңыз.
                Тікелей сілтеме: <a href={SRC} className="font-semibold underline underline-offset-2">teacher-lab-flame.vercel.app/kokshetau</a>
              </p>
              <ul className="mt-3 grid gap-1.5 text-[13.5px] sm:grid-cols-2">
                {HOW.map(([k, v]) => (
                  <li key={k}><b>{k}</b> — {v}</li>
                ))}
              </ul>
              <p className="mt-3 text-[12.5px] text-ink-muted">Қазіргі панорамалар — демонстрациялық иллюстрациялар; нақты 360° фотосуреттер кейін қосылады.</p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
